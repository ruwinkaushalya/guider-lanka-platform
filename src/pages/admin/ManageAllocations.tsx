// @ts-nocheck
import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { allocationDB, guideDB, jobDB } from '@/services/mockDatabase';
import { apiAdmin } from '@/services/api';
import { getAuthToken } from '@/services/authToken';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Eye, TrendingDown, BarChart3, Info, UserPlus, ArrowUpDown, AlertTriangle } from 'lucide-react';
import { giniCoefficient, recentJobsCount } from '@/lib/fairnessScoring';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'react-hot-toast';

export function ManageAllocations() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedAlloc, setSelectedAlloc] = useState<string | null>(null);
  const [showManualAssign, setShowManualAssign] = useState(false);
  const [overrideAlloc, setOverrideAlloc] = useState<string | null>(null);
  const [overrideStatus, setOverrideStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Manual assign form
  const [assignForm, setAssignForm] = useState({ jobId: '', guideId: '', reason: '' });

  const allocations = allocationDB.getAll();
  const guides = guideDB.getAll();
  const jobs = jobDB.getAll();

  const filtered = allocations.filter(a => {
    const matchesSearch = (a.guideName?.toLowerCase() || '').includes(search.toLowerCase()) ||
      (a.jobTitle?.toLowerCase() || '').includes(search.toLowerCase()) ||
      (a.agencyName?.toLowerCase() || '').includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const alloc = selectedAlloc ? allocationDB.getById(selectedAlloc) : null;

  // ─── Fairness & Gini (90-day window) ──────────────────────────
  const fairnessData = useMemo(() => {
    const guideCounts = guides.map(g => ({
      guide: g,
      recentCount: recentJobsCount(g.id, allocations),
    }));
    const recentCounts = guideCounts.map(gc => gc.recentCount);
    const gini = giniCoefficient(recentCounts);
    const maxRecent = Math.max(1, ...recentCounts);
    const avgRecent = recentCounts.length > 0
      ? recentCounts.reduce((a, b) => a + b, 0) / recentCounts.length
      : 0;
    const totalAssigned = recentCounts.reduce((a, b) => a + b, 0);
    return { guideCounts, gini, maxRecent, avgRecent, totalAssigned };
  }, [guides, allocations]);

  const giniTrend = useMemo(() => {
    const now = Date.now();
    const months: { label: string; gini: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date(now - (i + 1) * 30 * 86_400_000);
      const monthEnd = new Date(now - i * 30 * 86_400_000);
      const monthCounts = guides.map(g =>
        allocations.filter(a =>
          a.guideId === g.id &&
          ['confirmed', 'completed'].includes(a.status) &&
          new Date(a.allocationDate).getTime() >= monthStart.getTime() &&
          new Date(a.allocationDate).getTime() < monthEnd.getTime()
        ).length
      );
      months.push({
        label: monthStart.toLocaleDateString('en-US', { month: 'short' }),
        gini: giniCoefficient(monthCounts),
      });
    }
    return months;
  }, [guides, allocations]);

  const giniInterpretation = fairnessData.gini < 0.25
    ? 'Excellent — Jobs are well-distributed.'
    : fairnessData.gini < 0.4
      ? 'Moderate — Some inequality exists.'
      : 'High inequality — Fairness engine needs tuning.';

  const handleManualAssign = async () => {
    if (!assignForm.jobId || !assignForm.guideId) {
      toast.error('Please select both a job and a guide');
      return;
    }
    setSubmitting(true);
    const hasToken = !!getAuthToken();
    try {
      if (hasToken) {
        await apiAdmin.manualAssign({
          jobId: assignForm.jobId,
          guideId: assignForm.guideId,
          reason: assignForm.reason || undefined,
        });
      } else {
        toast.error('Backend API required for manual assignment');
        setSubmitting(false);
        return;
      }
      toast.success('Guide manually assigned to job');
      setShowManualAssign(false);
      setAssignForm({ jobId: '', guideId: '', reason: '' });
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to assign');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOverrideStatus = async (id: string, status: string) => {
    setSubmitting(true);
    const hasToken = !!getAuthToken();
    try {
      if (hasToken) {
        await apiAdmin.overrideAllocationStatus(id, status);
      } else {
        allocationDB.update(id, { status });
      }
      toast.success(`Allocation status updated to: ${status}`);
      setOverrideAlloc(null);
      setOverrideStatus('');
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to override');
    } finally {
      setSubmitting(false);
    }
  };

  // const COLORS = ['#0F4C2A', '#C9A84C', '#16A34A', '#DC2626'];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center shadow-glow">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold text-dark">Manage Allocations</h1>
            <p className="text-sm text-neutral">Monitor job distribution and override allocations</p>
          </div>
        </div>
        <Button
          onClick={() => setShowManualAssign(true)}
          className="bg-accent hover:bg-accent-dark text-white shadow-glow hover:shadow-glow-lg transition-all duration-200"
        >
          <UserPlus className="w-4 h-4 mr-1.5" />
          Manual Assign
        </Button>
      </div>

      {/* ─── Gini Coefficient Card ─── */}
      <motion.div
        className="bg-white rounded-2xl p-6 shadow-elevated border border-black/5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="flex items-start justify-between mb-5">
          <div>
            <h3 className="font-heading font-semibold text-dark flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Job Distribution Fairness
            </h3>
            <p className="text-xs text-neutral mt-1">90-day rolling window · lower Gini = fairer</p>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                  <Info className="w-4 h-4 text-neutral" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs bg-white border border-black/5 shadow-elevated p-3 text-xs text-neutral">
                <p><strong>Gini coefficient</strong> measures inequality in job distribution:</p>
                <ul className="list-disc list-inside mt-1 space-y-0.5">
                  <li>0.0 = perfectly equal</li>
                  <li>0.0–0.25 = excellent</li>
                  <li>0.25–0.40 = moderate</li>
                  <li>0.40+ = high inequality</li>
                </ul>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-5">
          <div className="bg-cream/50 rounded-xl p-4 text-center">
            <p className="text-xs text-neutral mb-1">Current Gini</p>
            <p className={`text-3xl font-bold font-heading ${
              fairnessData.gini < 0.25 ? 'text-success' : fairnessData.gini < 0.4 ? 'text-warning' : 'text-danger'
            }`}>
              {fairnessData.gini.toFixed(3)}
            </p>
            <p className="text-xs text-neutral mt-1">{giniInterpretation}</p>
          </div>
          <div className="bg-cream/50 rounded-xl p-4 text-center">
            <p className="text-xs text-neutral mb-1">Total Assigned (90d)</p>
            <p className="text-3xl font-bold font-heading text-dark">{fairnessData.totalAssigned}</p>
          </div>
          <div className="bg-cream/50 rounded-xl p-4 text-center">
            <p className="text-xs text-neutral mb-1">Avg Jobs / Guide</p>
            <p className="text-3xl font-bold font-heading text-dark">{fairnessData.avgRecent.toFixed(1)}</p>
          </div>
          <div className="bg-cream/50 rounded-xl p-4 text-center">
            <p className="text-xs text-neutral mb-1">Max Jobs (90d)</p>
            <p className="text-3xl font-bold font-heading text-dark">{fairnessData.maxRecent}</p>
          </div>
        </div>

        {giniTrend.length > 0 && (
          <div className="mb-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="w-4 h-4 text-neutral" />
              <p className="text-xs font-medium text-neutral">Gini Trend (Last 6 Months)</p>
            </div>
            <div className="flex items-end gap-2 h-24">
              {giniTrend.map((month) => {
                const height = Math.max(8, month.gini * 100);
                return (
                  <div key={month.label} className="flex-1 flex flex-col items-center gap-1">
                    <span className={`text-[10px] font-medium ${
                      month.gini < 0.25 ? 'text-success' : month.gini < 0.4 ? 'text-warning' : 'text-danger'
                    }`}>
                      {month.gini.toFixed(3)}
                    </span>
                    <div
                      className={`w-full rounded-t-lg transition-all duration-500 ${
                        month.gini < 0.25 ? 'bg-success/60' : month.gini < 0.4 ? 'bg-warning/60' : 'bg-danger/60'
                      }`}
                      style={{ height: `${height}%` }}
                    />
                    <span className="text-[10px] text-neutral">{month.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-2">
          {fairnessData.guideCounts
            .sort((a, b) => b.recentCount - a.recentCount)
            .map(gc => (
              <div key={gc.guide.id} className="flex items-center gap-3">
                <span className="text-sm text-dark w-32 truncate">{gc.guide.name}</span>
                <div className="flex-1 h-5 bg-cream rounded-full overflow-hidden relative">
                  <motion.div
                    className="h-full bg-gradient-to-r from-primary to-primary-light rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${(gc.recentCount / fairnessData.maxRecent) * 100}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                </div>
                <span className="text-sm text-neutral w-8 text-right">{gc.recentCount}</span>
              </div>
            ))}
        </div>
      </motion.div>

      {/* ─── Search & Filter ─── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral" />
          <Input placeholder="Search by guide, job, or agency..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-10" />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
        >
          <option value="all">All Status</option>
          <option value="offered">Offered</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
          <option value="expired">Expired</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* ─── Allocations Table ─── */}
      <div className="bg-white rounded-2xl shadow-elevated border border-black/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-cream/50">
              <tr>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Guide</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Agency</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Job</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Dates</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Score</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Status</th>
                <th className="text-right text-xs font-medium text-neutral uppercase px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(a => (
                <tr
                  key={a.id}
                  className="border-t border-black/5 hover:bg-cream/30 transition-colors"
                >
                  <td className="px-4 py-3 text-sm font-medium text-dark">{a.guideName}</td>
                  <td className="px-4 py-3 text-sm text-neutral">{a.agencyName}</td>
                  <td className="px-4 py-3 text-sm text-neutral">{a.jobTitle}</td>
                  <td className="px-4 py-3 text-sm text-neutral whitespace-nowrap">
                    {new Date(a.startDate).toLocaleDateString()} - {new Date(a.endDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    {a.compositeScore !== undefined ? (
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        a.compositeScore >= 0.7 ? 'bg-success/10 text-success' : a.compositeScore >= 0.4 ? 'bg-warning/10 text-warning' : 'bg-danger/10 text-danger'
                      }`}>
                        {Math.round(a.compositeScore * 100)}%
                      </span>
                    ) : (
                      <span className="text-xs text-neutral">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-primary hover:bg-primary/10" onClick={() => setSelectedAlloc(a.id)}>
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-accent hover:bg-accent/10"
                        onClick={() => {
                          setOverrideAlloc(a.id);
                          setOverrideStatus(a.status);
                        }}
                        title="Override status"
                      >
                        <ArrowUpDown className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {alloc && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedAlloc(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <h3 className="font-heading text-lg font-bold text-dark mb-4">Allocation Details</h3>
            <div className="space-y-2 text-sm">
              <p><span className="text-neutral">Guide:</span> <span className="text-dark">{alloc.guideName}</span></p>
              <p><span className="text-neutral">Agency:</span> <span className="text-dark">{alloc.agencyName}</span></p>
              <p><span className="text-neutral">Job:</span> <span className="text-dark">{alloc.jobTitle}</span></p>
              <p><span className="text-neutral">Dates:</span> <span className="text-dark">{new Date(alloc.startDate).toLocaleDateString()} - {new Date(alloc.endDate).toLocaleDateString()}</span></p>
              <p><span className="text-neutral">Status:</span> <StatusBadge status={alloc.status} /></p>
              <p><span className="text-neutral">Allocated:</span> <span className="text-dark">{new Date(alloc.allocationDate).toLocaleDateString()}</span></p>
              {alloc.compositeScore !== undefined && (
                <p><span className="text-neutral">Composite Score:</span> <span className="text-dark font-semibold">{Math.round(alloc.compositeScore * 100)}%</span></p>
              )}
              {alloc.scoreBreakdown && (
                <div className="pt-2 border-t border-black/5 space-y-1">
                  <p className="text-xs text-neutral font-medium">Score Breakdown</p>
                  <div className="flex gap-3 text-xs">
                    <span>Fairness: <strong>{Math.round(alloc.scoreBreakdown.fairness * 100)}%</strong></span>
                    <span>Suitability: <strong>{Math.round(alloc.scoreBreakdown.suitability * 100)}%</strong></span>
                    <span>Rating: <strong>{Math.round(alloc.scoreBreakdown.rating * 100)}%</strong></span>
                  </div>
                </div>
              )}
            </div>
            <Button className="w-full mt-4 bg-primary hover:bg-primary-dark text-white shadow-glow" onClick={() => setSelectedAlloc(null)}>Close</Button>
          </motion.div>
        </div>
      )}

      {/* Status Override Modal */}
      {overrideAlloc && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOverrideAlloc(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
              <ArrowUpDown className="w-6 h-6 text-accent-dark" />
            </div>
            <h3 className="font-heading text-lg font-bold text-dark text-center mb-2">Override Allocation Status</h3>
            <p className="text-sm text-neutral text-center mb-4">
              Manually change the status of this allocation.
            </p>
            <select
              value={overrideStatus}
              onChange={e => setOverrideStatus(e.target.value)}
              className="w-full h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm mb-4"
            >
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
              <option value="expired">Expired</option>
            </select>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setOverrideAlloc(null)}>
                Cancel
              </Button>
              <Button
                className="flex-1 bg-accent hover:bg-accent-dark text-white"
                onClick={() => handleOverrideStatus(overrideAlloc, overrideStatus)}
                disabled={submitting}
              >
                {submitting ? 'Updating...' : 'Update Status'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Manual Assignment Modal */}
      {showManualAssign && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowManualAssign(false)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center shadow-glow">
                <UserPlus className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-dark">Manual Assignment</h3>
                <p className="text-xs text-neutral">Override automatic allocation system</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Select Job</label>
                <select
                  value={assignForm.jobId}
                  onChange={e => setAssignForm(f => ({ ...f, jobId: e.target.value }))}
                  className="w-full h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                >
                  <option value="">Choose a job...</option>
                  {jobs.filter(j => j.status === 'open' || j.status === 'assigned').map(j => (
                    <option key={j.id} value={j.id}>
                      {j.title} — {j.destination} ({j.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Select Guide</label>
                <select
                  value={assignForm.guideId}
                  onChange={e => setAssignForm(f => ({ ...f, guideId: e.target.value }))}
                  className="w-full h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                >
                  <option value="">Choose a guide...</option>
                  {guides.filter(g => g.status === 'approved').map(g => (
                    <option key={g.id} value={g.id}>
                      {g.name} — {g.district} ({g.languages?.slice(0, 2).join(', ')})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Reason (optional)</label>
                <textarea
                  value={assignForm.reason}
                  onChange={e => setAssignForm(f => ({ ...f, reason: e.target.value }))}
                  placeholder="Why are you overriding the automatic allocation?"
                  className="w-full min-h-[60px] rounded-xl border border-black/10 bg-white px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                />
              </div>

              <div className="flex items-start gap-2 p-3 bg-warning/10 rounded-xl">
                <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
                <p className="text-xs text-warning/80">
                  Manual assignments bypass the fairness engine and may create an uneven distribution of jobs among guides.
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1" onClick={() => setShowManualAssign(false)}>
                Cancel
              </Button>
              <Button
                className="flex-1 bg-accent hover:bg-accent-dark text-white"
                onClick={handleManualAssign}
                disabled={submitting}
              >
                {submitting ? 'Assigning...' : 'Assign Guide'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
