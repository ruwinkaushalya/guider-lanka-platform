// @ts-nocheck
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Users, Building2, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { apiAdmin } from '@/services/api';
import { getAuthToken } from '@/services/authToken';
import { guideDB, agencyDB } from '@/services/mockDatabase';
import { motion, AnimatePresence } from 'framer-motion';

interface PendingSummary {
  guides: number;
  agencies: number;
  total: number;
}

export function AdminNotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState<PendingSummary>({ guides: 0, agencies: 0, total: 0 });
  const [pendingGuides, setPendingGuides] = useState<Array<{ id: string; name: string; district: string }>>([]);
  const [pendingAgencies, setPendingAgencies] = useState<Array<{ id: string; agencyName: string; district: string }>>([]);
  const [loading, setLoading] = useState(false);

  const loadPending = async () => {
    setLoading(true);
    const hasToken = !!getAuthToken();

    if (hasToken) {
      try {
        const [summaryRes, guidesRes, agenciesRes] = await Promise.all([
          apiAdmin.getPendingSummary(),
          apiAdmin.getGuides(),
          apiAdmin.getAgencies(),
        ]);
        setSummary(summaryRes.pending);
        const allGuides = (guidesRes.guides as Array<Record<string, unknown>>) || [];
        setPendingGuides(allGuides.filter((g: Record<string, unknown>) => g.status === 'pending') as Array<{ id: string; name: string; district: string }>);
        const allAgencies = (agenciesRes.agencies as Array<Record<string, unknown>>) || [];
        setPendingAgencies(allAgencies.filter((a: Record<string, unknown>) => a.status === 'pending') as Array<{ id: string; agencyName: string; district: string }>);
        setLoading(false);
        return;
      } catch {
        // Fallback
      }
    }

    const localPendingGuides = guideDB.getByStatus('pending');
    const localPendingAgencies = agencyDB.getByStatus('pending');
    setPendingGuides(localPendingGuides);
    setPendingAgencies(localPendingAgencies);
    setSummary({
      guides: localPendingGuides.length,
      agencies: localPendingAgencies.length,
      total: localPendingGuides.length + localPendingAgencies.length,
    });
    setLoading(false);
  };

  useEffect(() => {
    loadPending();
    // Refresh every 30 seconds
    const interval = setInterval(loadPending, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5 text-dark" />
          {summary.total > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 bg-danger text-white text-[10px] rounded-full flex items-center justify-center font-medium px-1">
              {summary.total}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 bg-white/95 backdrop-blur-xl border border-black/5 rounded-2xl shadow-elevated" align="end">
        <div className="flex items-center justify-between p-4 border-b border-black/5">
          <h4 className="font-heading font-semibold text-sm">Pending Approvals</h4>
          {summary.total > 0 && (
            <span className="text-[10px] px-2 py-0.5 bg-danger/10 text-danger rounded-full font-medium">
              {summary.total} pending
            </span>
          )}
        </div>
        <div className="max-h-72 overflow-y-auto">
          <AnimatePresence>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : summary.total === 0 ? (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center text-sm text-neutral py-8"
              >
                <CheckCircle className="w-8 h-8 text-success/40 mx-auto mb-2" />
                All clear — no pending approvals
              </motion.p>
            ) : (
              <>
                {/* Pending Guides */}
                {pendingGuides.length > 0 && (
                  <div className="px-3 pt-3 pb-1">
                    <p className="text-[10px] text-neutral uppercase font-semibold tracking-wider mb-1.5">
                      Guides ({pendingGuides.length})
                    </p>
                    {pendingGuides.slice(0, 3).map(guide => (
                      <motion.div
                        key={guide.id}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-cream/50 cursor-pointer transition-colors"
                        onClick={() => { navigate('/admin/guides'); setOpen(false); }}
                      >
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Users className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-dark truncate">{guide.name}</p>
                          <p className="text-[10px] text-neutral">{guide.district}</p>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 bg-warning/10 text-warning rounded-full">Pending</span>
                      </motion.div>
                    ))}
                  </div>
                )}

                {/* Pending Agencies */}
                {pendingAgencies.length > 0 && (
                  <div className="px-3 pt-1 pb-3">
                    <p className="text-[10px] text-neutral uppercase font-semibold tracking-wider mb-1.5">
                      Agencies ({pendingAgencies.length})
                    </p>
                    {pendingAgencies.slice(0, 3).map(agency => (
                      <motion.div
                        key={agency.id}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-cream/50 cursor-pointer transition-colors"
                        onClick={() => { navigate('/admin/agencies'); setOpen(false); }}
                      >
                        <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                          <Building2 className="w-4 h-4 text-accent-dark" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-dark truncate">{agency.agencyName}</p>
                          <p className="text-[10px] text-neutral">{agency.district}</p>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 bg-warning/10 text-warning rounded-full">Pending</span>
                      </motion.div>
                    ))}
                  </div>
                )}

                {(pendingGuides.length > 3 || pendingAgencies.length > 3) && (
                  <p className="text-center text-[10px] text-neutral pb-2">
                    +{Math.max(0, pendingGuides.length - 3) + Math.max(0, pendingAgencies.length - 3)} more...
                  </p>
                )}
              </>
            )}
          </AnimatePresence>
        </div>
        {summary.total > 0 && (
          <div className="flex gap-2 p-2 border-t border-black/5">
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-[11px] text-success hover:bg-success/5 rounded-lg h-8"
              onClick={() => { navigate('/admin/guides'); setOpen(false); }}
            >
              <CheckCircle className="w-3.5 h-3.5 mr-1" />
              Review Guides
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-[11px] text-accent-dark hover:bg-accent/5 rounded-lg h-8"
              onClick={() => { navigate('/admin/agencies'); setOpen(false); }}
            >
              <Building2 className="w-3.5 h-3.5 mr-1" />
              Review Agencies
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
