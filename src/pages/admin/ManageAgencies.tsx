// @ts-nocheck
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { agencyDB, notificationDB } from '@/services/mockDatabase';
import { apiAdmin } from '@/services/api';
import { getAuthToken } from '@/services/authToken';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, UserCheck, UserX, Ban, Eye, Edit3, Trash2, Save, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { generateId } from '@/lib/id';

interface AgencyRow {
  id: string;
  agencyName: string;
  email: string;
  district: string;
  registrationNo: string;
  status: string;
  phone?: string;
  address?: string;
  contactPerson?: string;
}

export function ManageAgencies() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedAgency, setSelectedAgency] = useState<string | null>(null);
  const [editAgency, setEditAgency] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [agencies, setAgencies] = useState<AgencyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editForm, setEditForm] = useState<Partial<AgencyRow>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadAgencies = async () => {
    const hasToken = !!getAuthToken();
    if (hasToken) {
      try {
        const res = await apiAdmin.getAgencies();
        setAgencies((res.agencies as AgencyRow[]) || []);
        setLoading(false);
        return;
      } catch {
        // Fallback
      }
    }
    setAgencies(agencyDB.getAll() as unknown as AgencyRow[]);
    setLoading(false);
  };

  useEffect(() => {
    loadAgencies();
  }, []);

  const filtered = agencies.filter(a => {
    const matchesSearch = a.agencyName?.toLowerCase().includes(search.toLowerCase()) ||
      a.email?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleAction = async (id: string, action: 'approve' | 'reject' | 'deactivate') => {
    const hasToken = !!getAuthToken();
    const statusMap = { approve: 'approved', reject: 'rejected', deactivate: 'deactivated' };
    const status = statusMap[action];

    if (hasToken) {
      try {
        if (action === 'approve') await apiAdmin.approveAgency(id);
        else if (action === 'reject') await apiAdmin.rejectAgency(id);
        else await apiAdmin.deactivateAgency(id);
      } catch {
        agencyDB.update(id, { status });
      }
    } else {
      agencyDB.update(id, { status });
    }

    if (action === 'approve') {
      notificationDB.create({
        id: generateId('notif'),
        recipientId: id,
        recipientRole: 'agency',
        title: 'Account Approved',
        message: 'Your agency account has been approved. You can now post tour requirements.',
        type: 'success',
        isRead: false,
        createdAt: new Date(),
      });
    }

    toast.success(`Agency ${action}d`);
    await loadAgencies();
  };

  const startEdit = (agency: AgencyRow) => {
    setEditAgency(agency.id);
    setEditForm({
      agencyName: agency.agencyName,
      email: agency.email,
      district: agency.district,
      registrationNo: agency.registrationNo,
      phone: agency.phone || '',
      address: agency.address || '',
    });
  };

  const handleEdit = async () => {
    if (!editAgency || !editForm.agencyName) {
      toast.error('Agency name is required');
      return;
    }
    setSubmitting(true);
    const hasToken = !!getAuthToken();
    try {
      if (hasToken) {
        await apiAdmin.updateAgency(editAgency, editForm);
      } else {
        agencyDB.update(editAgency, editForm);
      }
      toast.success('Agency updated');
      setEditAgency(null);
      setEditForm({});
      await loadAgencies();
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
        await apiAdmin.deleteAgency(id);
      } else {
        agencyDB.delete(id);
      }
      toast.success('Agency deleted');
      setDeleteConfirm(null);
      await loadAgencies();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to delete');
    } finally {
      setSubmitting(false);
    }
  };

  const agency = selectedAgency ? agencies.find(a => a.id === selectedAgency) : null;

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
      <h1 className="font-heading text-2xl font-bold text-dark">Manage Agencies</h1>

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
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Agency</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">District</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Reg. No</th>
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
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shadow-sm">
                        <span className="text-xs font-bold text-accent-dark">{a.agencyName?.charAt(0)}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-dark">{a.agencyName}</p>
                        <p className="text-xs text-neutral">{a.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-neutral">{a.district}</td>
                  <td className="px-4 py-3 text-sm text-neutral">{a.registrationNo}</td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-primary hover:bg-primary/10" onClick={() => setSelectedAgency(a.id)}>
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-accent hover:bg-accent/10" onClick={() => startEdit(a)}>
                        <Edit3 className="w-3.5 h-3.5" />
                      </Button>
                      {a.status === 'pending' && (
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-success hover:bg-success/10" onClick={() => handleAction(a.id, 'approve')}>
                          <UserCheck className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {a.status === 'pending' && (
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-danger hover:bg-danger/10" onClick={() => handleAction(a.id, 'reject')}>
                          <UserX className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      {a.status === 'approved' && (
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-warning hover:bg-warning/10" onClick={() => handleAction(a.id, 'deactivate')}>
                          <Ban className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-danger hover:bg-danger/10" onClick={() => setDeleteConfirm(a.id)}>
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

      {agency && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedAgency(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <h3 className="font-heading text-lg font-bold text-dark mb-4">{agency.agencyName}</h3>
            <div className="space-y-2 text-sm">
              <p><span className="text-neutral">Email:</span> <span className="text-dark">{agency.email}</span></p>
              {agency.phone && <p><span className="text-neutral">Phone:</span> <span className="text-dark">{agency.phone}</span></p>}
              {agency.registrationNo && <p><span className="text-neutral">Registration:</span> <span className="text-dark">{agency.registrationNo}</span></p>}
              {agency.district && <p><span className="text-neutral">District:</span> <span className="text-dark">{agency.district}</span></p>}
              {agency.address && <p><span className="text-neutral">Address:</span> <span className="text-dark">{agency.address}</span></p>}
            </div>
            <Button className="w-full mt-4 bg-primary hover:bg-primary-dark text-white shadow-glow" onClick={() => setSelectedAgency(null)}>Close</Button>
          </motion.div>
        </div>
      )}

      {/* Edit Modal */}
      {editAgency && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setEditAgency(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <h3 className="font-heading text-lg font-bold text-dark mb-4">Edit Agency</h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Agency Name</label>
                <Input value={editForm.agencyName || ''} onChange={e => setEditForm(f => ({ ...f, agencyName: e.target.value }))} />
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
                <label className="text-sm font-medium text-dark block mb-1">Registration No</label>
                <Input value={editForm.registrationNo || ''} onChange={e => setEditForm(f => ({ ...f, registrationNo: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Address</label>
                <textarea
                  value={editForm.address || ''}
                  onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))}
                  className="w-full min-h-[60px] rounded-xl border border-black/10 bg-white px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1" onClick={() => setEditAgency(null)}>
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
            <h3 className="font-heading text-lg font-bold text-dark text-center mb-2">Delete Agency?</h3>
            <p className="text-sm text-neutral text-center mb-6">
              This will permanently remove this agency. Their account, job postings, and data will be deleted.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
              <Button className="flex-1 bg-danger hover:bg-danger/90 text-white" onClick={() => handleDelete(deleteConfirm)} disabled={submitting}>
                {submitting ? 'Deleting...' : 'Delete Agency'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
