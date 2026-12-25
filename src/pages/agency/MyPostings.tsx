import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { jobDB, allocationDB, notificationDB, guideDB } from '@/services/mockDatabase';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Eye, CheckCircle, XCircle, Users, Star, MapPin, Award, Languages } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { generateId } from '@/lib/id';
import { motion, AnimatePresence } from 'framer-motion';

export function MyPostings() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [completeConfirm, setCompleteConfirm] = useState<string | null>(null);
  const [cancelConfirm, setCancelConfirm] = useState<string | null>(null);
  const [applicantsJobId, setApplicantsJobId] = useState<string | null>(null);

  const allJobs = jobDB.getByAgencyId(currentUser?.id || '');

  const filteredJobs = allJobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(search.toLowerCase()) ||
      job.destination.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || job.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleComplete = (jobId: string) => {
    const job = jobDB.getById(jobId);
    if (!job || job.status === 'completed') {
      toast.error('Tour is already completed');
      setCompleteConfirm(null);
      return;
    }
    jobDB.update(jobId, { status: 'completed' });
    const allocs = allocationDB.getByJobId(jobId);
    allocs.forEach(alloc => {
      // Only count confirmed allocations that haven't been completed yet
      if (alloc.status !== 'confirmed') return;
      const guide = guideDB.getById(alloc.guideId);
      if (guide) {
        guideDB.update(guide.id, {
          totalJobsCompleted: guide.totalJobsCompleted + 1,
        });
      }
      allocationDB.update(alloc.id, { status: 'completed' });
      notificationDB.create({
        id: generateId('notif'),
        recipientId: alloc.guideId,
        recipientRole: 'guide',
        title: 'Tour Completed',
        message: `Your tour has been marked as completed. Well done!`,
        type: 'success',
        isRead: false,
        createdAt: new Date(),
      });
    });
    toast.success('Tour marked as completed!');
    setCompleteConfirm(null);
  };

  const handleCancel = (jobId: string) => {
    jobDB.update(jobId, { status: 'cancelled' });
    toast.success('Job cancelled');
    setCancelConfirm(null);
  };

  const handleAcceptApplicant = (allocId: string) => {
    const alloc = allocationDB.getById(allocId);
    if (!alloc) return;

    allocationDB.update(allocId, { status: 'confirmed' });
    jobDB.update(alloc.jobId, { status: 'assigned' });

    // Reject other applicants for this job
    const otherAllocs = allocationDB.getByJobId(alloc.jobId).filter(a => a.id !== allocId && a.status === 'applied');
    otherAllocs.forEach(a => {
      allocationDB.update(a.id, { status: 'rejected' });
      notificationDB.create({
        id: generateId('notif'),
        recipientId: a.guideId,
        recipientRole: 'guide',
        title: 'Application Declined',
        message: `Your application for "${a.jobTitle}" was not selected. Another guide was chosen for this tour.`,
        type: 'warning',
        isRead: false,
        createdAt: new Date(),
      });
    });

    notificationDB.create({
      id: generateId('notif'),
      recipientId: alloc.guideId,
      recipientRole: 'guide',
      title: 'Application Accepted',
      message: `Congratulations! Your application for "${alloc.jobTitle}" has been accepted by ${alloc.agencyName}. Your booking is confirmed.`,
      type: 'success',
      isRead: false,
      createdAt: new Date(),
    });

    toast.success('Applicant accepted! Guide has been notified.');
    setApplicantsJobId(null);
  };

  const handleRejectApplicant = (allocId: string) => {
    const alloc = allocationDB.getById(allocId);
    if (!alloc) return;

    allocationDB.update(allocId, { status: 'rejected' });
    notificationDB.create({
      id: generateId('notif'),
      recipientId: alloc.guideId,
      recipientRole: 'guide',
      title: 'Application Declined',
      message: `Your application for "${alloc.jobTitle}" was not selected.`,
      type: 'warning',
      isRead: false,
      createdAt: new Date(),
    });

    toast.success('Applicant declined.');
  };

  const applicantJob = applicantsJobId ? jobDB.getById(applicantsJobId) : null;
  const applicants = applicantsJobId
    ? allocationDB.getByJobId(applicantsJobId).filter(a => a.status === 'applied')
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-bold text-slate-900">My Postings</h1>
        <Button onClick={() => navigate('/agency/post-tour')} className="bg-primary hover:bg-primary-dark text-white shadow-glow hover:shadow-glow-lg transition-all duration-300 hover:-translate-y-0.5">
          Post New Tour
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search by title or destination..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
        >
          <option value="all">All Status</option>
          <option value="open">Open</option>
          <option value="assigned">Assigned</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {filteredJobs.length === 0 ? (
        <EmptyState
          title="No job postings"
          message={search || statusFilter !== 'all' ? 'No jobs match your filters.' : 'Create your first tour posting to find guides.'}
          actionLabel="Post a Tour"
          onAction={() => navigate('/agency/post-tour')}
        />
      ) : (
        <div className="bg-white rounded-2xl shadow-elevated border border-slate-200/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Title</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Destination</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Dates</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Applicants</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredJobs.map(job => {
                  const jobApplicants = allocationDB.getByJobId(job.id).filter(a => a.status === 'applied');
                  return (
                    <tr
                      key={job.id}
                      className="border-t border-slate-200/50 hover:bg-slate-50/50 transition-colors"
                    >
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">{job.title}</td>
                      <td className="px-4 py-3 text-sm text-slate-500">{job.destination}</td>
                      <td className="px-4 py-3 text-sm text-slate-500 whitespace-nowrap">
                        {new Date(job.startDate).toLocaleDateString()} - {new Date(job.endDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={job.status} /></td>
                      <td className="px-4 py-3">
                        {jobApplicants.length > 0 ? (
                          <button
                            onClick={() => setApplicantsJobId(job.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary bg-primary/5 hover:bg-primary/10 px-2.5 py-1 rounded-full transition-colors"
                          >
                            <Users className="w-3.5 h-3.5" /> {jobApplicants.length}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => navigate(`/agency/matched/${job.id}`)} className="h-7 px-2 text-primary hover:bg-primary/10 transition-all duration-300 hover:scale-110">
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                          {job.status === 'assigned' && (
                            <Button size="sm" variant="ghost" onClick={() => setCompleteConfirm(job.id)} className="h-7 px-2 text-success hover:bg-success/10 transition-all duration-300 hover:scale-110">
                              <CheckCircle className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          {job.status === 'open' && (
                            <Button size="sm" variant="ghost" onClick={() => setCancelConfirm(job.id)} className="h-7 px-2 text-danger hover:bg-danger/10 transition-all duration-300 hover:scale-110">
                              <XCircle className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Applicants Modal */}
      <AnimatePresence>
        {applicantsJobId && applicantJob && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            onClick={() => setApplicantsJobId(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-2xl shadow-2xl border border-slate-200/60 w-full max-w-2xl max-h-[80vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-white/95 backdrop-blur-sm border-b border-slate-100 p-4 flex items-center justify-between z-10">
                <div>
                  <h2 className="font-heading text-lg font-bold text-slate-900">Applicants</h2>
                  <p className="text-xs text-slate-500">{applicantJob.title} — {applicants.length} applicant{applicants.length !== 1 ? 's' : ''}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setApplicantsJobId(null)} className="h-8 w-8 p-1 rounded-full hover:bg-slate-100">
                  <XCircle className="w-4 h-4 text-slate-400" />
                </Button>
              </div>

              <div className="p-4 space-y-3">
                {applicants.length === 0 ? (
                  <EmptyState title="No applicants yet" message="Guides who apply for this tour will appear here." />
                ) : (
                  applicants.map((alloc, index) => {
                    const guide = guideDB.getById(alloc.guideId);
                    if (!guide) return null;
                    return (
                      <motion.div
                        key={alloc.id}
                        initial={{ opacity: 1, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="bg-slate-50/80 rounded-xl p-4 border border-slate-100"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center flex-shrink-0">
                            {guide.profilePhoto ? (
                              <img src={guide.profilePhoto} alt={guide.name} className="w-full h-full rounded-xl object-cover" />
                            ) : (
                              <span className="text-lg font-heading font-bold text-primary">{guide.name.charAt(0)}</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-1">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="font-heading font-semibold text-sm text-slate-900">{guide.name}</h4>
                              <div className="flex items-center gap-1 text-xs text-amber-500">
                                <Star className="w-3.5 h-3.5 fill-amber-400" /> {guide.averageRating}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-2">
                              <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-primary" /> {guide.district}</span>
                              <span className="flex items-center gap-1"><Languages className="w-3 h-3 text-primary" /> {guide.languages.slice(0, 2).join(', ')}</span>
                              <span className="flex items-center gap-1"><Award className="w-3 h-3 text-primary" /> {guide.totalJobsCompleted} jobs</span>
                            </div>
                            <div className="flex flex-wrap gap-1 mb-2">
                              {guide.specializations.map(spec => (
                                <span key={spec} className="text-[10px] bg-accent/10 text-accent-dark px-1.5 py-0.5 rounded-full">{spec}</span>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                className="flex-1 bg-success hover:bg-success/90 text-white text-xs h-8"
                                onClick={() => handleAcceptApplicant(alloc.id)}
                              >
                                <CheckCircle className="w-3.5 h-3.5 mr-1" /> Accept
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1 border-danger text-danger hover:bg-danger/10 text-xs h-8"
                                onClick={() => handleRejectApplicant(alloc.id)}
                              >
                                <XCircle className="w-3.5 h-3.5 mr-1" /> Decline
                              </Button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={completeConfirm !== null}
        onOpenChange={() => setCompleteConfirm(null)}
        title="Mark as Complete?"
        description="This will mark the tour as completed. The guide will be notified."
        confirmLabel="Complete"
        onConfirm={() => completeConfirm && handleComplete(completeConfirm)}
      />

      <ConfirmDialog
        open={cancelConfirm !== null}
        onOpenChange={() => setCancelConfirm(null)}
        title="Cancel Job?"
        description="This will cancel the job posting. Guides will be notified."
        confirmLabel="Cancel Job"
        onConfirm={() => cancelConfirm && handleCancel(cancelConfirm)}
        variant="danger"
      />
    </div>
  );
}
