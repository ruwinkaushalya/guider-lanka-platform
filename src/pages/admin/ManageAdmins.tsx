// @ts-nocheck
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, Shield, Trash2, Key, Eye, EyeOff } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { apiAdminUsers, type AdminUser } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { userDB } from '@/services/mockDatabase';

export function ManageAdmins() {
  const { currentUser } = useAuth();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [showResetPassword, setShowResetPassword] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'admin' as string,
  });
  const [submitting, setSubmitting] = useState(false);

  // Reset password state
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadAdmins = async () => {
    try {
      const res = await apiAdminUsers.getAll();
      setAdmins(res.users);
    } catch (err) {
      console.warn('API failed, falling back to local DB:', err);
      try {
        const localUsers = userDB.getAll();
        const localAdmins = localUsers
          .filter(u => u.role === 'admin' || u.id?.startsWith('admin-'))
          .map(u => ({
            id: u.id,
            name: u.name || (u as any).agencyName || 'System Admin',
            email: u.email,
            role: u.role || 'admin',
            status: u.status || 'approved',
            createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
            updatedAt: u.updatedAt ? new Date(u.updatedAt).toISOString() : new Date().toISOString(),
          }));
        setAdmins(localAdmins as AdminUser[]);
      } catch (localErr) {
        console.error('Failed to load local admins:', localErr);
        toast.error('Failed to load admin users');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmins();
  }, []);

  const filteredAdmins = admins.filter(a =>
    (a.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (a.email || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      toast.error('Please fill in all fields');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setSubmitting(true);
    try {
      await apiAdminUsers.create({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
      });
      toast.success(`Admin "${form.name}" created successfully`);
      setShowCreateModal(false);
      setForm({ name: '', email: '', password: '', role: 'admin' });
      await loadAdmins();
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to create admin');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiAdminUsers.delete(id);
      toast.success('Admin user deleted');
      setShowDeleteConfirm(null);
      await loadAdmins();
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to delete admin');
    }
  };

  const handleResetPassword = async (id: string) => {
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setResetting(true);
    try {
      await apiAdminUsers.resetPassword(id, newPassword);
      toast.success('Password reset successfully');
      setShowResetPassword(null);
      setNewPassword('');
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to reset password');
    } finally {
      setResetting(false);
    }
  };

  const isSelf = (id: string) => id === currentUser?.id;
  const isSystemAdmin = (id: string) => id === 'admin-1';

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
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-glow-primary">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold text-dark">Manage Administrators</h1>
            <p className="text-sm text-neutral">Create and manage admin accounts</p>
          </div>
        </div>
        <Button
          onClick={() => setShowCreateModal(true)}
          className="bg-primary hover:bg-primary-dark text-white shadow-glow hover:shadow-glow-lg transition-all duration-200"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add Admin
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral" />
        <Input
          placeholder="Search admins by name or email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9 h-10"
        />
      </div>

      {/* Admin Table */}
      <div className="bg-white rounded-2xl shadow-elevated border border-black/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-cream/50">
              <tr>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Admin</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Email</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Role</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Status</th>
                <th className="text-left text-xs font-medium text-neutral uppercase px-4 py-3">Created</th>
                <th className="text-right text-xs font-medium text-neutral uppercase px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAdmins.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-neutral">
                    {search ? 'No admins match your search.' : 'No admin users found. Create one to get started.'}
                  </td>
                </tr>
              ) : (
                filteredAdmins.map((admin, idx) => (
                  <tr
                    key={admin.id}
                    className="border-t border-black/5 hover:bg-cream/30 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shadow-sm ring-1 ring-primary/10">
                          <span className="text-sm font-bold text-primary">
                            {admin.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-dark flex items-center gap-2">
                            {admin.name}
                            {isSelf(admin.id) && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-accent/10 text-accent-dark rounded-full font-medium">You</span>
                            )}
                          </p>
                          {isSystemAdmin(admin.id) && (
                            <p className="text-[10px] text-neutral">System Admin</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral">{admin.email}</td>
                    <td className="px-4 py-3">
                      {admin.role === 'super_admin' ? (
                        <span className="px-2 py-0.5 bg-accent/10 text-accent-dark text-xs rounded-full font-medium">
                          Super Admin
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full font-medium">
                          Admin
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                        admin.status === 'approved'
                          ? 'bg-success/10 text-success'
                          : admin.status === 'pending'
                            ? 'bg-warning/10 text-warning'
                            : 'bg-danger/10 text-danger'
                      }`}>
                        {admin.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral">
                      {new Date(admin.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 justify-end">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-warning hover:bg-warning/10 transition-all duration-200"
                          onClick={() => { setShowResetPassword(admin.id); setNewPassword(''); }}
                          title="Reset password"
                        >
                          <Key className="w-3.5 h-3.5" />
                        </Button>
                        {!isSystemAdmin(admin.id) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-danger hover:bg-danger/10 transition-all duration-200"
                            onClick={() => setShowDeleteConfirm(admin.id)}
                            title={isSelf(admin.id) ? 'You cannot delete yourself' : 'Delete admin'}
                            disabled={isSelf(admin.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Admin Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowCreateModal(false)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-glow-primary">
                <Plus className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-dark">Create Admin User</h3>
                <p className="text-xs text-neutral">Add a new administrator account</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Full Name</label>
                <Input
                  placeholder="e.g. John Manager"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Email</label>
                <Input
                  type="email"
                  placeholder="e.g. john@guiderlanka.lk"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Password</label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min. 6 characters"
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral hover:text-dark transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-dark block mb-1">Admin Level</label>
                <select
                  value={form.role}
                  onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                  className="w-full h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
                >
                  <option value="admin">Administrator (Standard)</option>
                  <option value="super_admin">Super Admin (Full Access)</option>
                </select>
                <p className="text-[10px] text-neutral mt-1">Super Admins can manage other admins. Standard admins can manage guides, agencies, and content.</p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-primary hover:bg-primary-dark text-white shadow-glow"
                onClick={handleCreate}
                disabled={submitting}
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    Creating...
                  </span>
                ) : (
                  'Create Admin'
                )}
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowDeleteConfirm(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="w-12 h-12 rounded-full bg-danger/10 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-danger" />
            </div>
            <h3 className="font-heading text-lg font-bold text-dark text-center mb-2">Delete Admin?</h3>
            <p className="text-sm text-neutral text-center mb-6">
              This will permanently remove this admin user. They will no longer be able to access the admin panel.
            </p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowDeleteConfirm(null)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-danger hover:bg-danger/90 text-white"
                onClick={() => handleDelete(showDeleteConfirm)}
              >
                Delete
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Reset Password Modal */}
      {showResetPassword && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowResetPassword(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="w-12 h-12 rounded-full bg-warning/10 flex items-center justify-center mx-auto mb-4">
              <Key className="w-6 h-6 text-warning" />
            </div>
            <h3 className="font-heading text-lg font-bold text-dark text-center mb-2">Reset Password</h3>
            <p className="text-sm text-neutral text-center mb-4">
              Set a new password for this admin user.
            </p>
            <div className="relative mb-4">
              <Input
                type={showNewPassword ? 'text' : 'password'}
                placeholder="Min. 6 characters"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral hover:text-dark transition-colors"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => { setShowResetPassword(null); setNewPassword(''); }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-primary hover:bg-primary-dark text-white shadow-glow"
                onClick={() => handleResetPassword(showResetPassword!)}
                disabled={resetting || newPassword.length < 6}
              >
                {resetting ? 'Resetting...' : 'Reset Password'}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
