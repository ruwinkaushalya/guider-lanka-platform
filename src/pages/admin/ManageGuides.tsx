// @ts-nocheck
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { guideDB, notificationDB } from '@/services/mockDatabase';
import { apiAdmin } from '@/services/api';
import { getAuthToken } from '@/services/authToken';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, UserCheck, UserX, Ban, Eye, Edit3, Trash2, Save, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { generateId } from '@/lib/id';

interface GuideRow {
  id: string;
  name: string;
  email: string;
  district: string;
  languages: string[];
  specializations?: string[];
  status: string;
  totalJobsCompleted: number;
  phone?: string;
  NIC?: string;
  licenseNo?: string;
  bio?: string;
  averageRating?: number;
  createdAt?: string | Date;
}

export function ManageGuides() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedGuide, setSelectedGuide] = useState<string | null>(null);
  const [editGuide, setEditGuide] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [guides, setGuides] = useState<GuideRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editForm, setEditForm] = useState<Partial<GuideRow>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadGuides = async () => {
    const hasToken = !!getAuthToken();
    if (hasToken) {
      try {
        const res = await apiAdmin.getGuides();
        setGuides((res.guides as GuideRow[]) || []);
        setLoading(false);
        return;
      } catch {
        // Fallback to localStorage
      }
    }
    setGuides(guideDB.getAll() as unknown as GuideRow[]);
    setLoading(false);
  };

  useEffect(() => {
    loadGuides();
  }, []);

  const filtered = guides.filter(g => {
    const matchesSearch = g.name?.toLowerCase().includes(search.toLowerCase()) ||
      g.email?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || g.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleAction = async (id: string, action: 'approve' | 'reject' | 'deactivate') => {
    const hasToken = !!getAuthToken();
    const statusMap = { approve: 'approved', reject: 'rejected', deactivate: 'deactivated' };
    const status = statusMap[action];

    if (hasToken) {
      try {
        if (action === 'approve') await apiAdmin.approveGuide(id);
        else if (action === 'reject') await apiAdmin.rejectGuide(id);
        else await apiAdmin.deactivateGuide(id);
      } catch {
        guideDB.update(id, { status });
      }
    } else {
      guideDB.update(id, { status });
    }

    if (action === 'approve') {
      notificationDB.create({
        id: generateId('notif'),
        recipientId: id,
        recipientRole: 'guide',
        title: 'Account Approved',
        message: 'Your guide account has been approved. You can now receive job offers.',
        type: 'success',
        isRead: false,
        createdAt: new Date(),
      });
    }

    toast.success(`Guide ${action}d`);
    await loadGuides();
  };

  const handleEdit = async () => {
    if (!editGuide || !editForm.name) {
      toast.error('Name is required');
      return;
    }
    setSubmitting(true);
    const hasToken = !!getAuthToken();
    try {
      if (hasToken) {
        await apiAdmin.updateGuide(editGuide, editForm);
      } else {
        guideDB.update(editGuide, editForm);
      }
      toast.success('Guide updated');
      setEditGuide(null);
      setEditForm({});
      await loadGuides();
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
        await apiAdmin.deleteGuide(id);
      } else {
        guideDB.delete(id);
      }
      toast.success('Guide deleted');
      setDeleteConfirm(null);
      await loadGuides();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to delete');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (guide: GuideRow) => {
    setEditGuide(guide.id);
    setEditForm({
      name: guide.name,
      email: guide.email,
      district: guide.district,
      phone: guide.phone || '',
      NIC: guide.NIC || '',
      licenseNo: guide.licenseNo || '',
      bio: guide.bio || '',
      languages: guide.languages || [],
      specializations: guide.specializations || [],
    });
  };

  const guide = selectedGuide ? guides.find(g => g.id === selectedGuide) : null;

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
      <h1 className="font-heading text-2xl font-bold text-dark">Manage Guides</h1>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral" />
          <Input placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-10" />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="deactivated">Deactivated</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-elevated border border-black/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-cream/50">
              <tr>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Name</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">District</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Languages</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Status</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Jobs</th>
                <th className="text-right text-xs font-medium text-neutral uppercase px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(g => (
                <tr
                  key={g.id}
                  className="border-t border-black/5 hover:bg-cream/30 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shadow-sm">
                        <span className="text-xs font-bold text-primary">{g.name?.charAt(0)}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-dark">{g.name}</p>
                        <p className="text-xs text-neutral">{g.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-neutral">{g.district}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(g.languages || []).slice(0, 2).map(l => (
                        <span key={l} className="px-1.5 py-0.5 bg-primary/10 text-primary text-[10px] rounded-full">{l}</span>
                      ))}
                      {(g.languages || []).length > 2 && <span className="text-[10px] text-neutral">+{(g.languages || []).length - 2}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={g.status} /></td>
                  <td className="px-4 py-3 text-sm text-neutral">{g.totalJobsCompleted}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-primary hover:bg-primary/10" onClick={() => setSelectedGuide(g.id)}>
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-accent hover:bg-accent/10" onClick={() => startEdit(g)}>
                        <Edit3 className="w-3.5 h-3.5" />
                      </Button>
                      {g.status === 'pending' && (
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-success hover:bg-success/10" onClick={() => handleAction(g.id, 'approve')}>
                          <UserCheck className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {g.status === 'pending' && (
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-danger hover:bg-danger/10" onClick={() => handleAction(g.id, 'reject')}>
                          <UserX className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {g.status === 'approved' && (
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-warning hover:bg-warning/10" onClick={() => handleAction(g.id, 'deactivate')}>
                          <Ban className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-danger hover:bg-danger/10" onClick={() => setDeleteConfirm(g.id)}>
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

      {/* Profile Modal */}
      {guide && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedGuide(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <h3 className="font-heading text-lg font-bold text-dark mb-4">{guide.name}</h3>
            <div className="space-y-2 text-sm">
              <p><span className="text-neutral">Email:</span> <span className="text-dark">{guide.email}</span></p>
              {guide.phone && <p><span className="text-neutral">Phone:</span> <span className="text-dark">{guide.phone}</span></p>}
              {guide.NIC && <p><span className="text-neutral">NIC:</span> <span className="text-dark">{guide.NIC}</span></p>}
              {guide.licenseNo && <p><span className="text-neutral">License:</span> <span className="text-dark">{guide.licenseNo}</span></p>}
              {guide.district && <p><span className="text-neutral">District:</span> <span className="text-dark">{guide.district}</span></p>}
              {guide.languages && <p><span className="text-neutral">Languages:</span> <span className="text-dark">{guide.languages.join(', ')}</span></p>}
              {guide.specializations && <p><span className="text-neutral">Specializations:</span> <span className="text-dark">{guide.specializations.join(', ')}</span></p>}
              {guide.bio && <p><span className="text-neutral">Bio:</span> <span className="text-dark">{guide.bio}</span></p>}
            </div>
            <Button className="w-full mt-4 bg-primary hover:bg-primary-dark text-white shadow-glow" onClick={() => setSelectedGuide(null)}>Close</Button>
          </motion.div>
        </div>
      )}

      {/* Edit Modal */}
      {editGuide && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setEditGuide(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <h3 className="font-heading text-lg font-bold text-dark mb-4">Edit Guide</h3>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Name</label>
                <Input value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Email</label>
                <Input type="email" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Phone</label>
                <Input value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">District</label>
                <Input value={editForm.district || ''} onChange={e => setEditForm(f => ({ ...f, district: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">NIC</label>
                <Input value={editForm.NIC || ''} onChange={e => setEditForm(f => ({ ...f, NIC: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">License No</label>
                <Input value={editForm.licenseNo || ''} onChange={e => setEditForm(f => ({ ...f, licenseNo: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Bio</label>
                <textarea
                  value={editForm.bio || ''}
                  onChange={e => setEditForm(f => ({ ...f, bio: e.target.value }))}
                  className="w-full min-h-[80px] rounded-xl border border-black/10 bg-white px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1" onClick={() => setEditGuide(null)}>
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
            <h3 className="font-heading text-lg font-bold text-dark text-center mb-2">Delete Guide?</h3>
            <p className="text-sm text-neutral text-center mb-6">
              This will permanently remove this guide from the system. Their account, allocations, and data will be deleted.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
              <Button className="flex-1 bg-danger hover:bg-danger/90 text-white" onClick={() => handleDelete(deleteConfirm)} disabled={submitting}>
                {submitting ? 'Deleting...' : 'Delete Guide'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
