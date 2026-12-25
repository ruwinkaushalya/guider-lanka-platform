import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getAuthToken } from '@/services/authToken';
import { apiAdmin } from '@/services/api';
import { Search, RefreshCw, History, Shield, UserX, Edit3, Trash2, CheckCircle, XCircle, Settings, Link } from 'lucide-react';
import {  } from '@/components/ui/select';

const ACTION_ICONS: Record<string, React.ElementType> = {
  approve_guide: CheckCircle,
  reject_guide: XCircle,
  deactivate_guide: UserX,
  approve_agency: CheckCircle,
  reject_agency: XCircle,
  deactivate_agency: UserX,
  update_guide: Edit3,
  delete_guide: Trash2,
  update_agency: Edit3,
  delete_agency: Trash2,
  update_job: Edit3,
  delete_job: Trash2,
  delete_review: Trash2,
  manual_assign: Link,
  override_allocation_status: Edit3,
  update_settings: Settings,
  seed_settings: Settings,
  create_admin: Shield,
  delete_admin: UserX,
  reset_password: Shield,
};

const ACTION_LABELS: Record<string, string> = {
  approve_guide: 'Approved Guide',
  reject_guide: 'Rejected Guide',
  deactivate_guide: 'Deactivated Guide',
  approve_agency: 'Approved Agency',
  reject_agency: 'Rejected Agency',
  deactivate_agency: 'Deactivated Agency',
  update_guide: 'Updated Guide',
  delete_guide: 'Deleted Guide',
  update_agency: 'Updated Agency',
  delete_agency: 'Deleted Agency',
  update_job: 'Updated Job',
  delete_job: 'Deleted Job',
  delete_review: 'Deleted Review',
  manual_assign: 'Manual Assignment',
  override_allocation_status: 'Override Allocation',
  update_settings: 'Updated Settings',
  seed_settings: 'Seeded Settings',
  create_admin: 'Created Admin',
  delete_admin: 'Deleted Admin',
  reset_password: 'Reset Password',
  login: 'Login',
  logout: 'Logout',
};

const RESOURCE_COLORS: Record<string, string> = {
  guides: 'bg-primary/10 text-primary',
  agencies: 'bg-accent/10 text-accent-dark',
  jobs: 'bg-success/10 text-success',
  allocations: 'bg-warning/10 text-warning',
  settings: 'bg-neutral/10 text-neutral',
  reviews: 'bg-danger/10 text-danger',
  users: 'bg-primary/10 text-primary',
};

interface AuditEntry {
  id: string;
  adminName: string;
  adminEmail: string;
  action: string;
  resource: string;
  details: string;
  timestamp: string;
}

export function ActivityLog() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');

  const loadLogs = async () => {
    if (!getAuthToken()) {
      setLoading(false);
      return;
    }
    try {
      const params: { limit?: number; action?: string; resource?: string } = {};
      if (actionFilter) params.action = actionFilter;
      if (resourceFilter) params.resource = resourceFilter;
      const res = await apiAdmin.getAuditLogs({ ...params, limit: 200 });
      setLogs(res.logs || []);
    } catch {
      console.log('[ActivityLog] API not available');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadLogs(); }, [actionFilter, resourceFilter]);

  const filteredLogs = logs.filter(l =>
    l.adminName?.toLowerCase().includes(search.toLowerCase()) ||
    l.details?.toLowerCase().includes(search.toLowerCase()) ||
    l.action?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center shadow-glow">
            <History className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold text-dark">Activity Log</h1>
            <p className="text-sm text-neutral">Audit trail of all admin actions</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-9"
          onClick={loadLogs}
          disabled={loading}
        >
          <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral" />
          <Input
            placeholder="Search logs..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-10"
          />
        </div>
        <select
          value={actionFilter}
          onChange={e => setActionFilter(e.target.value)}
          className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm min-w-[160px]"
        >
          <option value="">All Actions</option>
          <option value="approve_guide">Approve Guide</option>
          <option value="reject_guide">Reject Guide</option>
          <option value="deactivate_guide">Deactivate Guide</option>
          <option value="approve_agency">Approve Agency</option>
          <option value="reject_agency">Reject Agency</option>
          <option value="manual_assign">Manual Assign</option>
          <option value="delete_review">Delete Review</option>
          <option value="update_settings">Update Settings</option>
        </select>
        <select
          value={resourceFilter}
          onChange={e => setResourceFilter(e.target.value)}
          className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm min-w-[140px]"
        >
          <option value="">All Resources</option>
          <option value="guides">Guides</option>
          <option value="agencies">Agencies</option>
          <option value="jobs">Jobs</option>
          <option value="allocations">Allocations</option>
          <option value="settings">Settings</option>
          <option value="reviews">Reviews</option>
          <option value="users">Users</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-elevated border border-black/5 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-12">
            <History className="w-12 h-12 text-neutral/30 mx-auto mb-3" />
            <p className="text-sm text-neutral">No activity logs yet</p>
            <p className="text-xs text-neutral/60 mt-1">Admin actions will appear here as you manage the system</p>
          </div>
        ) : (
          <div className="divide-y divide-black/5">
            {filteredLogs.map((log) => {
              const Icon = ACTION_ICONS[log.action] || Shield;
              const label = ACTION_LABELS[log.action] || log.action;
              return (
                <div key={log.id} className="p-4 hover:bg-cream/30 transition-colors flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${RESOURCE_COLORS[log.resource] || 'bg-neutral/10 text-neutral'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-dark">{log.adminName}</span>
                      <span className="text-xs text-neutral">•</span>
                      <span className="text-xs font-medium text-primary">{label}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${RESOURCE_COLORS[log.resource] || 'bg-neutral/10 text-neutral'}`}>
                        {log.resource}
                      </span>
                    </div>
                    <p className="text-sm text-neutral mt-0.5">{log.details}</p>
                    <p className="text-[10px] text-neutral/60 mt-1">
                      {new Date(log.timestamp).toLocaleString()}
                      <span className="mx-1">•</span>
                      {log.adminEmail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
}
