// @ts-nocheck
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { jobDB } from '@/services/mockDatabase';
import { apiAdmin } from '@/services/api';
import { getAuthToken } from '@/services/authToken';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Eye, Edit3, Trash2, Save, X } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface JobRow {
  id: string;
  title: string;
  agencyName: string;
  agencyId: string;
  destination: string;
  district: string;
  startDate: string;
  endDate: string;
  status: string;
  guidesNeeded: number;
  requiredLanguages: string[];
  requiredSpecializations: string[];
  budget?: string;
  description?: string;
  requirements?: string;
}

export function ManageJobs() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  const [editJob, setEditJob] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editForm, setEditForm] = useState<Partial<JobRow>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadJobs = async () => {
    const hasToken = !!getAuthToken();
    if (hasToken) {
      try {
        const res = await apiAdmin.getJobs();
        setJobs((res.jobs as JobRow[]) || []);
        setLoading(false);
        return;
      } catch {
        // Fallback
      }
    }
    setJobs(jobDB.getAll() as unknown as JobRow[]);
    setLoading(false);
  };

  useEffect(() => { loadJobs(); }, []);

  const filtered = jobs.filter(j => {
    const matchesSearch = j.title?.toLowerCase().includes(search.toLowerCase()) ||
      j.destination?.toLowerCase().includes(search.toLowerCase()) ||
      j.agencyName?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || j.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const startEdit = (job: JobRow) => {
    setEditJob(job.id);
    setEditForm({
      title: job.title,
      destination: job.destination,
      district: job.district,
      budget: job.budget || '',
      description: job.description || '',
      requirements: job.requirements || '',
      guidesNeeded: job.guidesNeeded,
      startDate: job.startDate,
      endDate: job.endDate,
    });
  };

  const handleEdit = async () => {
    if (!editJob || !editForm.title) {
      toast.error('Title is required');
      return;
    }
    setSubmitting(true);
    const hasToken = !!getAuthToken();
    try {
      if (hasToken) {
        await apiAdmin.updateJob(editJob, editForm);
      } else {
        jobDB.update(editJob, editForm);
      }
      toast.success('Job updated');
      setEditJob(null);
      setEditForm({});
      await loadJobs();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to update');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSubmitting(true);
    const hasToken = !!getAuthToken();
    try {
      if (hasToken) {
        await apiAdmin.deleteJob(id);
      } else {
        jobDB.delete(id);
      }
      toast.success('Job deleted');
      setDeleteConfirm(null);
      await loadJobs();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to delete');
    } finally {
      setSubmitting(false);
    }
  };

  const job = selectedJob ? jobs.find(j => j.id === selectedJob) : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <h1 className="font-heading text-2xl font-bold text-dark">Manage Job Postings</h1>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral" />
          <Input placeholder="Search jobs by title, destination, or agency..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-10" />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
        >
          <option value="all">All Status</option>
          <option value="open">Open</option>
          <option value="assigned">Assigned</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-elevated border border-black/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-cream/50">
              <tr>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Title</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Agency</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Destination</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Dates</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Status</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Guides</th>
                <th className="text-right text-xs font-medium text-neutral uppercase px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(j => (
                <tr
                  key={j.id}
                  className="border-t border-black/5 hover:bg-cream/30 transition-colors"
                >
                  <td className="px-4 py-3 text-sm font-medium text-dark">{j.title}</td>
                  <td className="px-4 py-3 text-sm text-neutral">{j.agencyName}</td>
                  <td className="px-4 py-3 text-sm text-neutral">{j.destination}, {j.district}</td>
                  <td className="px-4 py-3 text-sm text-neutral whitespace-nowrap">
                    {new Date(j.startDate).toLocaleDateString()} - {new Date(j.endDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={j.status} /></td>
                  <td className="px-4 py-3 text-sm text-neutral">{j.guidesNeeded}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-primary hover:bg-primary/10" onClick={() => setSelectedJob(j.id)}>
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-accent hover:bg-accent/10" onClick={() => startEdit(j)}>
                        <Edit3 className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-danger hover:bg-danger/10" onClick={() => setDeleteConfirm(j.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {job && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedJob(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <h3 className="font-heading text-lg font-bold text-dark mb-4">{job.title}</h3>
            <div className="space-y-2 text-sm">
              <p><span className="text-neutral">Agency:</span> <span className="text-dark">{job.agencyName}</span></p>
              <p><span className="text-neutral">Destination:</span> <span className="text-dark">{job.destination}, {job.district}</span></p>
              <p><span className="text-neutral">Dates:</span> <span className="text-dark">{new Date(job.startDate).toLocaleDateString()} - {new Date(job.endDate).toLocaleDateString()}</span></p>
              <p><span className="text-neutral">Languages:</span> <span className="text-dark">{job.requiredLanguages?.join(', ')}</span></p>
              <p><span className="text-neutral">Specializations:</span> <span className="text-dark">{job.requiredSpecializations?.join(', ')}</span></p>
              <p><span className="text-neutral">Guides Needed:</span> <span className="text-dark">{job.guidesNeeded}</span></p>
              <p><span className="text-neutral">Budget:</span> <span className="text-dark">{job.budget || 'Not specified'}</span></p>
              {job.description && <p><span className="text-neutral">Description:</span> <span className="text-dark">{job.description}</span></p>}
              {job.requirements && <p><span className="text-neutral">Requirements:</span> <span className="text-dark">{job.requirements}</span></p>}
            </div>
            <Button className="w-full mt-4 bg-primary hover:bg-primary-dark text-white shadow-glow" onClick={() => setSelectedJob(null)}>Close</Button>
          </motion.div>
        </div>
      )}

      {/* Edit Modal */}
      {editJob && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setEditJob(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <h3 className="font-heading text-lg font-bold text-dark mb-4">Edit Job</h3>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Title</label>
                <Input value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Destination</label>
                <Input value={editForm.destination || ''} onChange={e => setEditForm(f => ({ ...f, destination: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">District</label>
                <Input value={editForm.district || ''} onChange={e => setEditForm(f => ({ ...f, district: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-dark block mb-1">Start Date</label>
                  <Input type="date" value={editForm.startDate ? new Date(editForm.startDate).toISOString().split('T')[0] : ''} onChange={e => setEditForm(f => ({ ...f, startDate: e.target.value }))} />
                </div>
                <div>
                  <label className="text-sm font-medium text-dark block mb-1">End Date</label>
                  <Input type="date" value={editForm.endDate ? new Date(editForm.endDate).toISOString().split('T')[0] : ''} onChange={e => setEditForm(f => ({ ...f, endDate: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Budget</label>
                <Input value={editForm.budget || ''} onChange={e => setEditForm(f => ({ ...f, budget: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Guides Needed</label>
                <Input type="number" value={editForm.guidesNeeded || 1} onChange={e => setEditForm(f => ({ ...f, guidesNeeded: parseInt(e.target.value) || 1 }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Description</label>
                <textarea
                  value={editForm.description || ''}
                  onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full min-h-[80px] rounded-xl border border-black/10 bg-white px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Requirements</label>
                <textarea
                  value={editForm.requirements || ''}
                  onChange={e => setEditForm(f => ({ ...f, requirements: e.target.value }))}
                  className="w-full min-h-[60px] rounded-xl border border-black/10 bg-white px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1" onClick={() => setEditJob(null)}>
                <X className="w-4 h-4 mr-1.5" /> Cancel
              </Button>
              <Button className="flex-1 bg-primary hover:bg-primary-dark text-white shadow-glow" onClick={handleEdit} disabled={submitting}>
                <Save className="w-4 h-4 mr-1.5" /> {submitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setDeleteConfirm(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="w-12 h-12 rounded-full bg-danger/10 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-danger" />
            </div>
            <h3 className="font-heading text-lg font-bold text-dark text-center mb-2">Delete Job?</h3>
            <p className="text-sm text-neutral text-center mb-6">
              This will permanently remove this job posting. Associated allocations will remain.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
              <Button className="flex-1 bg-danger hover:bg-danger/90 text-white" onClick={() => handleDelete(deleteConfirm)} disabled={submitting}>
                {submitting ? 'Deleting...' : 'Delete Job'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
