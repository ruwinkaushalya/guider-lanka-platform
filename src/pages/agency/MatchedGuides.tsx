import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { jobDB, allocationDB, findMatchedGuidesWithScores } from '@/services/mockDatabase';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { MapPin, Calendar, ArrowLeft, Clock, UserCheck, Award, TrendingUp } from 'lucide-react';
import type { RankedGuide } from '@/lib/fairnessScoring';

function ScoreBadge({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-1.5 h-1.5 rounded-full ${color}`} />
      <span className="text-xs text-slate-500">{label}</span>
      <span className="text-xs font-semibold text-slate-700">{Math.round(value * 100)}%</span>
    </div>
  );
}

export function MatchedGuides() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const job = jobId ? jobDB.getById(jobId) : null;

  if (!job || !jobId) {
    return <EmptyState title="Job not found" message="The requested job posting could not be found." />;
  }

  const rankedGuides: RankedGuide[] = findMatchedGuidesWithScores(job);

  // Check existing offers for this job
  const existingOffers = allocationDB.getByJobId(jobId).filter(
    a => ['offered', 'confirmed', 'expired', 'declined'].includes(a.status)
  );
  const currentOffer = existingOffers.find(a => a.status === 'offered');
  const confirmedAlloc = existingOffers.find(a => a.status === 'confirmed');

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <Button variant="ghost" onClick={() => navigate('/agency/my-postings')} className="text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-all duration-300">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Postings
      </Button>

      {/* Job Summary */}
      <motion.div
        className="bg-white rounded-2xl p-5 shadow-elevated border border-slate-200/60"
        whileHover={{ y: -2 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      >
        <div className="flex items-start justify-between mb-3">
          <h1 className="font-heading text-xl font-bold text-slate-900">{job.title}</h1>
          <StatusBadge status={job.status} />
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-slate-500">
          <span className="flex items-center gap-1"><MapPin className="w-4 h-4 text-primary" /> {job.destination}, {job.district}</span>
          <span className="flex items-center gap-1"><Calendar className="w-4 h-4 text-primary" /> {new Date(job.startDate).toLocaleDateString()} - {new Date(job.endDate).toLocaleDateString()}</span>
        </div>
        {job.budget && <p className="text-sm text-slate-500 mt-2">{job.budget}</p>}
      </motion.div>

      {/* Auto-Offer Status */}
      {confirmedAlloc ? (
        <motion.div
          className="bg-success/5 rounded-2xl p-5 border border-success/20 shadow-elevated"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="flex items-center gap-3">
            <UserCheck className="w-6 h-6 text-success" />
            <div>
              <h3 className="font-heading font-semibold text-success text-lg">Guide Confirmed</h3>
              <p className="text-sm text-success/80">
                {confirmedAlloc.guideName} has accepted this tour (Round {confirmedAlloc.offerRound})
              </p>
            </div>
          </div>
        </motion.div>
      ) : currentOffer ? (
        <motion.div
          className="bg-amber/5 rounded-2xl p-5 border border-amber/20 shadow-elevated"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-amber" />
            <div>
              <h3 className="font-heading font-semibold text-amber text-lg">Offer Pending</h3>
              <p className="text-sm text-amber/80">
                {currentOffer.guideName} has been offered this tour (Round {currentOffer.offerRound}).
                Waiting for response — expires {currentOffer.offerExpiry ? new Date(currentOffer.offerExpiry).toLocaleTimeString() : 'soon'}.
              </p>
              {currentOffer.compositeScore !== undefined && (
                <p className="text-xs text-amber/60 mt-1">
                  Composite score: {Math.round(currentOffer.compositeScore * 100)}/100
                </p>
              )}
            </div>
          </div>
        </motion.div>
      ) : job.status === 'open' && rankedGuides.length > 0 ? (
        <motion.div
          className="bg-primary/5 rounded-2xl p-5 border border-primary/20 shadow-elevated"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-primary" />
            <div>
              <h3 className="font-heading font-semibold text-primary text-lg">Auto-Offer Ready</h3>
              <p className="text-sm text-primary/80">
                Top-ranked guide will be offered this tour automatically. The engine uses:
                <span className="font-medium"> 60% fairness</span> (fewest recent jobs),
                <span className="font-medium"> 25% suitability</span> (language + fluency + region),
                <span className="font-medium"> 15% rating</span>.
              </p>
            </div>
          </div>
        </motion.div>
      ) : null}

      {/* Ranked Guide List */}
      <div>
        <h2 className="font-heading text-lg font-semibold text-slate-900 mb-1">
          Ranked Guides — Fairness Engine
        </h2>
        <p className="text-sm text-slate-500 mb-4">
          Guides ranked by composite score <span className="text-xs">(0.6·fairness + 0.25·suitability + 0.15·rating)</span>.
        </p>

        {rankedGuides.length === 0 ? (
          <EmptyState
            title="No matching guides"
            message="No eligible guides match your requirements. Check availability, languages, or specializations."
          />
        ) : (
          <div className="space-y-3">
            {rankedGuides.map((ranked, index) => {
              const guide = ranked.guide;
              const breakdown = ranked.breakdown;
              const hasOffer = existingOffers.some(a => a.guideId === guide.id);
              const isCurrentOffer = currentOffer?.guideId === guide.id;
              const wasDeclined = existingOffers.some(a => a.guideId === guide.id && a.status === 'declined');
              const wasExpired = existingOffers.some(a => a.guideId === guide.id && a.status === 'expired');

              return (
                <motion.div
                  key={guide.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className={`bg-white rounded-2xl p-5 shadow-elevated border transition-all duration-300 ${
                    isCurrentOffer
                      ? 'ring-2 ring-amber border-amber/40'
                      : hasOffer
                        ? 'ring-1 ring-slate-200 border-slate-200/60 opacity-70'
                        : 'border-slate-200/60 hover:shadow-lg'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {/* Rank Number */}
                    <div className="flex flex-col items-center gap-1">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold ${
                        index === 0
                          ? 'bg-gradient-to-br from-primary to-primary-light text-white shadow-glow'
                          : index === 1
                            ? 'bg-slate-100 text-slate-600'
                            : index === 2
                              ? 'bg-amber/10 text-amber'
                              : 'bg-slate-50 text-slate-400'
                      }`}>
                        {index + 1}
                      </div>
                      {index === 0 && !hasOffer && (
                        <TrendingUp className="w-4 h-4 text-primary" />
                      )}
                    </div>

                    {/* Guide Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-heading font-semibold text-slate-900">{guide.name}</h3>
                        {isCurrentOffer && (
                          <span className="px-2 py-0.5 bg-amber/10 text-amber text-xs font-medium rounded-full">
                            Current Offer
                          </span>
                        )}
                        {wasDeclined && (
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs font-medium rounded-full">
                            Declined
                          </span>
                        )}
                        {wasExpired && (
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs font-medium rounded-full">
                            Expired
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-slate-500 mb-2">{guide.district} · {guide.totalJobsCompleted} jobs completed</p>

                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {guide.languages.map(lang => (
                          <span key={lang} className="px-2 py-0.5 bg-primary/8 text-primary text-xs rounded-lg font-medium">
                            {lang}{guide.fluency?.[lang] ? ` (${Math.round(guide.fluency[lang] * 100)}%)` : ''}
                          </span>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {guide.specializations.map(spec => (
                          <span key={spec} className="px-2 py-0.5 bg-accent/8 text-accent-dark text-xs rounded-lg font-medium">
                            {spec}
                          </span>
                        ))}
                      </div>

                      {/* Score Breakdown */}
                      <div className="flex flex-wrap gap-3 mt-2 pt-2 border-t border-slate-100">
                        <ScoreBadge
                          label="Composite"
                          value={breakdown.composite}
                          color="bg-primary"
                        />
                        <ScoreBadge
                          label="Fairness"
                          value={breakdown.fairness}
                          color="bg-blue-500"
                        />
                        <ScoreBadge
                          label="Suitability"
                          value={breakdown.suitability}
                          color="bg-emerald-500"
                        />
                        <ScoreBadge
                          label="Rating"
                          value={breakdown.rating}
                          color="bg-amber-500"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
}
