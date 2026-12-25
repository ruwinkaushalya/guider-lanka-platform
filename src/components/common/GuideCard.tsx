import { Star, MapPin, Languages, Award } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import type { Guide } from '@/types';

interface GuideCardProps {
  guide: Guide;
  showActions?: boolean;
  onSelect?: (guide: Guide) => void;
  onViewProfile?: (guide: Guide) => void;
  matchReasons?: {
    available?: boolean;
    languageMatch?: boolean;
    specializationMatch?: boolean;
    districtMatch?: boolean;
    fairOpportunity?: boolean;
  };
}

export function GuideCard({ guide, showActions = false, onSelect, onViewProfile, matchReasons }: GuideCardProps) {
  return (
    <motion.div
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className="bg-white rounded-2xl p-5 shadow-card border border-black/5 hover:shadow-elevated transition-all duration-300 ease-spring"
    >
      <div className="flex items-start gap-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center flex-shrink-0 ring-2 ring-white shadow-sm">
          {guide.profilePhoto ? (
            <img src={guide.profilePhoto} alt={guide.name} className="w-full h-full rounded-2xl object-cover" />
          ) : (
            <span className="text-xl font-heading font-bold text-primary">{guide.name.charAt(0)}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-heading font-semibold text-dark truncate">{guide.name}</h3>
            <StatusBadge status={guide.availabilityStatus} />
          </div>
          <div className="flex items-center gap-1 text-sm text-neutral mb-2">
            <MapPin className="w-3.5 h-3.5" />
            <span>{guide.district}</span>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {guide.languages.slice(0, 3).map(lang => (
              <span key={lang} className="px-2.5 py-1 bg-primary/8 text-primary text-xs rounded-lg flex items-center gap-1.5 font-medium ring-1 ring-primary/10">
                <Languages className="w-3 h-3" />{lang}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {guide.specializations.map(spec => (
              <span key={spec} className="px-2.5 py-1 bg-accent/8 text-accent-dark text-xs rounded-lg flex items-center gap-1.5 font-medium ring-1 ring-accent/10">
                <Award className="w-3 h-3" />{spec}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-3 text-sm text-neutral">
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-accent fill-accent" />
              {guide.averageRating}
            </span>
            <span>{guide.totalJobsCompleted} jobs done</span>
          </div>
          {matchReasons && (
            <div className="mt-3 space-y-1">
              {matchReasons.fairOpportunity && (
                <span className="inline-flex items-center px-2 py-0.5 bg-success/10 text-success text-xs rounded-full">
                  Fair Match
                </span>
              )}
              <div className="flex flex-wrap gap-2 text-xs">
                {matchReasons.available && <span className="text-success">Available</span>}
                {matchReasons.languageMatch && <span className="text-success">Language match</span>}
                {matchReasons.specializationMatch && <span className="text-success">Specialization match</span>}
                {matchReasons.districtMatch && <span className="text-success">Same district</span>}
              </div>
            </div>
          )}
          {showActions && (
            <div className="flex gap-2 mt-3">
              <Button
                size="sm"
                variant="outline"
                className="flex-1 text-xs border-primary/20 text-primary hover:bg-primary/5 hover:border-primary/40 rounded-lg"
                onClick={() => onViewProfile?.(guide)}
              >
                View Profile
              </Button>
              <Button
                size="sm"
                className="flex-1 text-xs bg-primary hover:bg-primary-light text-white shadow-glow-primary rounded-lg"
                onClick={() => onSelect?.(guide)}
              >
                Select Guide
              </Button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
