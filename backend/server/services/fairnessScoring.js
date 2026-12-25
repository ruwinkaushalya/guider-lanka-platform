/**
 * Fairness Scoring Engine (Backend — CommonJS)
 *
 * Same algorithm as src/lib/fairnessScoring.ts.
 * Kept in sync: if you change weights or formulas here, update the frontend too.
 */

const WEIGHTS = { fairness: 0.6, suitability: 0.25, rating: 0.15 };
const WINDOW_DAYS = 90;

// ─── Fairness: fewer recent jobs ⇒ higher score ──────────────────

/** Count a guide's allocations (confirmed or completed) in the last N days. */
function recentJobsCount(guideId, allocations, windowDays = WINDOW_DAYS, now = Date.now()) {
  const cutoff = now - windowDays * 86_400_000;
  return allocations.filter(
    a =>
      a.guideId === guideId &&
      ['confirmed', 'completed'].includes(a.status) &&
      new Date(a.allocationDate).getTime() >= cutoff,
  ).length;
}

/** Normalized fairness: 1 = nobody has worked, 0 = max jobs in pool. */
function fairnessScore(recentCount, maxRecentInPool) {
  if (maxRecentInPool === 0) return 1;
  return 1 - recentCount / maxRecentInPool;
}

// ─── Suitability: how well this guide fits THIS job ──────────────

function suitabilityScore(guide, job) {
  const requiredLangs = job.requiredLanguages || [];

  // a) Fraction of required languages the guide covers
  const langCover =
    requiredLangs.length > 0
      ? requiredLangs.filter(l => (guide.languages || []).includes(l)).length / requiredLangs.length
      : 0;

  // b) Fluency bonus: avg fluency on matched languages (0–1)
  const matchedLanguages = requiredLangs.filter(l => (guide.languages || []).includes(l));
  const fluency = matchedLanguages.length > 0
    ? matchedLanguages.reduce((sum, l) => sum + ((guide.fluency?.[l]) ?? 0.5), 0) / matchedLanguages.length
    : 0;

  // c) Region familiarity
  const regionScore = (guide.districts || []).includes(job.district)
    ? 1.0
    : (guide.regions || []).includes(job.region || '')
      ? 0.6
      : 0.3;

  return 0.4 * langCover + 0.3 * fluency + 0.3 * regionScore;
}

// ─── Rating: normalized to 0–1 (0–5 scale) ──────────────────────

function ratingScore(guide) {
  return Math.max(0, Math.min(1, (guide.averageRating || 0) / 5));
}

// ─── Composite score for ONE guide ───────────────────────────────

function scoreGuide(guide, job, allocations, maxRecentInPool, now = Date.now()) {
  const recent = recentJobsCount(guide.id, allocations, WINDOW_DAYS, now);
  const fairness = fairnessScore(recent, maxRecentInPool);
  const suitability = suitabilityScore(guide, job);
  const rating = ratingScore(guide);
  const composite =
    WEIGHTS.fairness * fairness +
    WEIGHTS.suitability * suitability +
    WEIGHTS.rating * rating;

  return { fairness, suitability, rating, composite };
}

// ─── Filter eligible guides ──────────────────────────────────────

function filterEligibleGuides(guides, job, allocations, blockedDates) {
  const jobStart = new Date(job.startDate);
  const jobEnd = new Date(job.endDate);

  const baseFilter = guides
    .filter(g => g.status === 'approved' && g.availabilityStatus === 'available')
    .filter(g => {
      const guideBlocked = blockedDates.filter(b => b.guideId === g.id);
      return !guideBlocked.some(b => {
        const bd = new Date(b.date);
        return bd >= jobStart && bd <= jobEnd;
      });
    })
    .filter(g => {
      const guideAllocs = (allocations || []).filter(
        a => a.guideId === g.id && (a.status === 'confirmed' || a.status === 'applied'),
      );
      return !guideAllocs.some(a => {
        const aStart = new Date(a.startDate);
        const aEnd = new Date(a.endDate);
        return jobStart <= aEnd && jobEnd >= aStart;
      });
    })
    .filter(g => {
      const langMatch = (job.requiredLanguages || []).some(l => (g.languages || []).includes(l));
      const specMatch = (job.requiredSpecializations || []).some(s =>
        (g.specializations || []).includes(s),
      );
      return langMatch && specMatch;
    });

  // 48-hour cooldown: skip guides confirmed in the last 48h
  const COOLDOWN_MS = 48 * 60 * 60 * 1000;
  const now = Date.now();
  const cooldownFiltered = baseFilter.filter(g => {
    const recentConfirm = (allocations || []).some(
      a => a.guideId === g.id && a.status === 'confirmed' && new Date(a.allocationDate).getTime() > now - COOLDOWN_MS,
    );
    return !recentConfirm;
  });

  return cooldownFiltered.length > 0 ? cooldownFiltered : baseFilter;
}

// ─── Rank an already-filtered pool ───────────────────────────────

function rankEligibleGuides(eligibleGuides, job, allocations, now = Date.now()) {
  if (eligibleGuides.length === 0) return [];

  const maxRecent = Math.max(
    0,
    ...eligibleGuides.map(g => recentJobsCount(g.id, allocations, WINDOW_DAYS, now)),
  );

  return eligibleGuides
    .map(g => ({
      guide: g,
      breakdown: scoreGuide(g, job, allocations, maxRecent, now),
    }))
    .sort((a, b) =>
      b.breakdown.composite - a.breakdown.composite ||
      b.breakdown.fairness - a.breakdown.fairness ||
      b.breakdown.rating - a.breakdown.rating,
    );
}

// ─── Gini coefficient ────────────────────────────────────────────

function giniCoefficient(jobCounts) {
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

module.exports = {
  WEIGHTS,
  WINDOW_DAYS,
  recentJobsCount,
  fairnessScore,
  suitabilityScore,
  ratingScore,
  scoreGuide,
  filterEligibleGuides,
  rankEligibleGuides,
  giniCoefficient,
};
