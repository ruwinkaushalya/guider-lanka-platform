import type { Guide, JobPosting, GuideAllocation, ScoreBreakdown, MatchReasons } from '@/types';

// ─── Constants ───────────────────────────────────────────────────
export const FAIRNESS_WEIGHTS = { fairness: 0.6, suitability: 0.25, rating: 0.15 } as const;
const WINDOW_DAYS = 90;

// ─── Fairness: fewer recent jobs ⇒ higher score ──────────────────

/** Count a guide's allocations (confirmed or completed) in the last N days. */
export function recentJobsCount(
  guideId: string,
  allocations: GuideAllocation[],
  windowDays = WINDOW_DAYS,
  now = Date.now(),
): number {
  const cutoff = now - windowDays * 86_400_000;
  return allocations.filter(
    a =>
      a.guideId === guideId &&
      ['confirmed', 'completed'].includes(a.status) &&
      new Date(a.allocationDate).getTime() >= cutoff,
  ).length;
}

/** Normalized fairness: 1 = nobody has worked, 0 = max jobs in pool. */
export function fairnessScore(recentCount: number, maxRecentInPool: number): number {
  if (maxRecentInPool === 0) return 1;
  return 1 - recentCount / maxRecentInPool;
}

// ─── Suitability: how well this guide fits THIS job ──────────────

/**
 * Suitability blend: 0.4 language coverage + 0.3 fluency + 0.3 region familiarity.
 * Fluency bonus captures how well the guide speaks each matched language.
 * Region familiarity rewards guides who serve the destination district or region.
 */
export function suitabilityScore(guide: Guide, job: JobPosting): number {
  // a) Fraction of required languages the guide covers
  const langCover =
    job.requiredLanguages.length > 0
      ? job.requiredLanguages.filter(l => guide.languages.includes(l)).length /
        job.requiredLanguages.length
      : 0;

  // b) Fluency bonus: avg fluency on the matched languages (0–1)
  const matchedLanguages = job.requiredLanguages.filter(l => guide.languages.includes(l));
  const fluency = matchedLanguages.length > 0
    ? matchedLanguages.reduce((sum, l) => sum + (guide.fluency?.[l] ?? 0.5), 0) / matchedLanguages.length
    : 0;

  // c) Region familiarity
  //    1.0 if guide serves the destination district
  //    0.6 if guide covers the job's region but not the exact district
  //    0.3 otherwise
  const regionScore = guide.districts?.includes(job.district)
    ? 1.0
    : guide.regions?.includes(job.region ?? '')
      ? 0.6
      : 0.3;

  return 0.4 * langCover + 0.3 * fluency + 0.3 * regionScore;
}

// ─── Rating: normalized to 0–1 (0–5 scale) ──────────────────────

export function ratingScore(guide: Guide): number {
  return Math.max(0, Math.min(1, (guide.averageRating ?? 0) / 5));
}

// ─── Composite score for ONE guide ───────────────────────────────

export function scoreGuide(
  guide: Guide,
  job: JobPosting,
  allocations: GuideAllocation[],
  maxJobsInPool: number,
  now = Date.now(),
): ScoreBreakdown {
  const fairness = fairnessScore(guide.totalJobsCompleted, maxJobsInPool);
  const suitability = suitabilityScore(guide, job);
  const rating = ratingScore(guide);
  const composite =
    FAIRNESS_WEIGHTS.fairness * fairness +
    FAIRNESS_WEIGHTS.suitability * suitability +
    FAIRNESS_WEIGHTS.rating * rating;

  return { fairness, suitability, rating, composite };
}

// ─── Match reason builder ────────────────────────────────────────

export function buildMatchReasons(
  guide: Guide,
  job: JobPosting,
  avgJobs: number,
): MatchReasons {
  return {
    available: guide.availabilityStatus === 'available',
    languageMatch: job.requiredLanguages.every(l => guide.languages?.includes(l)),
    specializationMatch: job.requiredSpecializations.every(s => guide.specializations?.includes(s)),
    districtMatch: guide.district === job.district,
    fairOpportunity: guide.totalJobsCompleted < avgJobs,
  };
}

// ─── Rank an already-filtered pool of eligible guides ────────────

export interface RankedGuide {
  guide: Guide;
  breakdown: ScoreBreakdown;
}

export function rankEligibleGuides(
  eligibleGuides: Guide[],
  job: JobPosting,
  allocations: GuideAllocation[],
  now = Date.now(),
): RankedGuide[] {
  if (eligibleGuides.length === 0) return [];

  const maxJobs = Math.max(
    0,
    ...eligibleGuides.map(g => g.totalJobsCompleted),
  );

  return eligibleGuides
    .map(g => ({
      guide: g,
      breakdown: scoreGuide(g, job, allocations, maxJobs, now),
    }))
    .sort((a, b) =>
      // Primary: composite score descending
      b.breakdown.composite - a.breakdown.composite ||
      // Tie-break: fairness descending (lower jobs = higher fairness)
      b.breakdown.fairness - a.breakdown.fairness ||
      // Final tie-break: rating descending
      b.breakdown.rating - a.breakdown.rating,
    );
}

// ─── Filter eligible guides (availability + dates + match) ───────

/** 48-hour cooldown: skip guides assigned in the last 48 hours unless pool would be empty. */
const COOLDOWN_MS = 48 * 60 * 60 * 1000;

export function filterEligibleGuides(
  guides: Guide[],
  job: JobPosting,
  allocations: GuideAllocation[],
  blockedDates: { guideId: string; date: string }[],
): Guide[] {
  const jobStart = new Date(job.startDate);
  const jobEnd = new Date(job.endDate);

  const baseFilter = guides
    .filter(g => g.status === 'approved' && g.availabilityStatus === 'available')
    .filter(g => {
      // Exclude guides with blocked dates during the job period
      const guideBlocked = blockedDates.filter(b => b.guideId === g.id);
      return !guideBlocked.some(b => {
        const bd = new Date(b.date);
        return bd >= jobStart && bd <= jobEnd;
      });
    })
    .filter(g => {
      // Exclude guides with overlapping confirmed or applied allocations
      const guideAllocs = allocations.filter(
        a => a.guideId === g.id && (a.status === 'confirmed' || a.status === 'applied'),
      );
      return !guideAllocs.some(a => {
        const aStart = new Date(a.startDate);
        const aEnd = new Date(a.endDate);
        return jobStart <= aEnd && jobEnd >= aStart;
      });
    })
    .filter(g => {
      // Must match ALL required languages AND ALL required specializations
      const langMatch = job.requiredLanguages.every(l => g.languages?.includes(l));
      const specMatch = job.requiredSpecializations.every(s => g.specializations?.includes(s));
      return langMatch && specMatch;
    });

  // Apply 48-hour cooldown: skip guides who were assigned (confirmed) in the last 48h
  const now = Date.now();
  const cooldownFiltered = baseFilter.filter(g => {
    const recentConfirm = allocations.some(
      a => a.guideId === g.id && a.status === 'confirmed' && new Date(a.allocationDate).getTime() > now - COOLDOWN_MS,
    );
    return !recentConfirm;
  });

  // If cooldown would empty the pool, fall back to the full base filter
  return cooldownFiltered.length > 0 ? cooldownFiltered : baseFilter;
}

// ─── Gini coefficient for fairness visualization ─────────────────

/** 0 = perfectly equal distribution, 1 = total inequality. */
export function giniCoefficient(jobCounts: number[]): number {
  const n = jobCounts.length;
  if (n === 0) return 0;
  const sorted = [...jobCounts].sort((a, b) => a - b);
  const total = sorted.reduce((s, v) => s + v, 0);
  if (total === 0) return 0;
  let cumulative = 0;
  for (let i = 0; i < n; i++) {
    cumulative += (i + 1) * sorted[i];
  }
  return (2 * cumulative) / (n * total) - (n + 1) / n;
}
