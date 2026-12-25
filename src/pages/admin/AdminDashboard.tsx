import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatCard } from '@/components/common/StatCard';
import { guideDB, agencyDB, jobDB, allocationDB, getStats } from '@/services/mockDatabase';
import { apiAdmin } from '@/services/api';
import { getAuthToken } from '@/services/authToken';
import { Users, Building2, Briefcase, CheckCircle, UserCheck, UserX, TrendingUp, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { toast } from 'react-hot-toast';
import { generateId } from '@/lib/id';
import { notificationDB } from '@/services/mockDatabase';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const } }
};

interface DashboardStats {
  totalGuides: number;
  pendingGuides: number;
  totalAgencies: number;
  pendingAgencies: number;
  activeJobs: number;
  totalJobs: number;
  completedAllocations: number;
  pendingAllocations: number;
  confirmedAllocations: number;
}

export function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({ totalGuides: 0, pendingGuides: 0, totalAgencies: 0, pendingAgencies: 0, activeJobs: 0, totalJobs: 0, completedAllocations: 0, pendingAllocations: 0, confirmedAllocations: 0 });
  const [pendingGuides, setPendingGuides] = useState<Array<{id: string; name: string; email: string; district: string}>>([]);
  const [pendingAgencies, setPendingAgencies] = useState<Array<{id: string; agencyName: string; email: string; district: string}>>([]);
  const [jobStatusData, setJobStatusData] = useState<Array<{name: string; value: number}>>([]);
  const [allocStatusData, setAllocStatusData] = useState<Array<{name: string; value: number}>>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    const hasToken = !!getAuthToken();

    if (hasToken) {
      try {
        // Try loading from API
        const [statsRes, guidesRes, agenciesRes, jobsRes, allocsRes] = await Promise.all([
          apiAdmin.getStats(),
          apiAdmin.getGuides(),
          apiAdmin.getAgencies(),
          apiAdmin.getJobs(),
          apiAdmin.getAllocations(),
        ]);

        const s = statsRes.stats;
        setStats(s as unknown as DashboardStats);

        const allGuides = (guidesRes.guides as Array<Record<string, unknown>>) || [];
        setPendingGuides(allGuides.filter((g: Record<string, unknown>) => g.status === 'pending') as Array<{id: string; name: string; email: string; district: string}>);

        const allAgencies = (agenciesRes.agencies as Array<Record<string, unknown>>) || [];
        setPendingAgencies(allAgencies.filter((a: Record<string, unknown>) => a.status === 'pending') as Array<{id: string; agencyName: string; email: string; district: string}>);

        const allJobs = (jobsRes.jobs as Array<Record<string, unknown>>) || [];
        setJobStatusData([
          { name: 'Open', value: allJobs.filter((j: Record<string, unknown>) => j.status === 'open').length },
          { name: 'Assigned', value: allJobs.filter((j: Record<string, unknown>) => j.status === 'assigned').length },
          { name: 'Completed', value: allJobs.filter((j: Record<string, unknown>) => j.status === 'completed').length },
          { name: 'Cancelled', value: allJobs.filter((j: Record<string, unknown>) => j.status === 'cancelled').length },
        ]);

        const allAllocs = (allocsRes.allocations as Array<Record<string, unknown>>) || [];
        setAllocStatusData([
          { name: 'Pending', value: allAllocs.filter((a: Record<string, unknown>) => a.status === 'pending').length },
          { name: 'Confirmed', value: allAllocs.filter((a: Record<string, unknown>) => a.status === 'confirmed').length },
          { name: 'Completed', value: allAllocs.filter((a: Record<string, unknown>) => a.status === 'completed').length },
          { name: 'Rejected', value: allAllocs.filter((a: Record<string, unknown>) => a.status === 'rejected').length },
        ]);

        setLoading(false);
        return;
      } catch (err) {
        console.log('[Dashboard] API failed, falling back to localStorage:', (err as Error).message);
      }
    }

    // Fallback: load from localStorage (mockDatabase)
    const localStats = getStats();
    setStats(localStats);

    const localPendingGuides = guideDB.getByStatus('pending');
    setPendingGuides(localPendingGuides);

    const localPendingAgencies = agencyDB.getByStatus('pending');
    setPendingAgencies(localPendingAgencies);

    setJobStatusData([
      { name: 'Open', value: jobDB.getAll().filter(j => j.status === 'open').length },
      { name: 'Assigned', value: jobDB.getAll().filter(j => j.status === 'assigned').length },
      { name: 'Completed', value: jobDB.getAll().filter(j => j.status === 'completed').length },
      { name: 'Cancelled', value: jobDB.getAll().filter(j => j.status === 'cancelled').length },
    ]);

    setAllocStatusData([
      { name: 'Pending', value: allocationDB.getByStatus('pending').length },
      { name: 'Confirmed', value: allocationDB.getByStatus('confirmed').length },
      { name: 'Completed', value: allocationDB.getByStatus('completed').length },
      { name: 'Rejected', value: allocationDB.getByStatus('rejected').length },
    ]);

    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApproveGuide = async (id: string) => {
    const hasToken = !!getAuthToken();
    if (hasToken) {
      try {
        await apiAdmin.approveGuide(id);
      } catch {
        // Fallback to localStorage
        guideDB.update(id, { status: 'approved' });
      }
    } else {
      guideDB.update(id, { status: 'approved' });
    }

    // Create notification (localStorage for now)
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

    toast.success('Guide approved');
    await loadData();
  };

  const handleRejectGuide = async (id: string) => {
    const hasToken = !!getAuthToken();
    if (hasToken) {
      try {
        await apiAdmin.rejectGuide(id);
      } catch {
        guideDB.update(id, { status: 'rejected' });
      }
    } else {
      guideDB.update(id, { status: 'rejected' });
    }
    toast.success('Guide rejected');
    await loadData();
  };

  const handleApproveAgency = async (id: string) => {
    const hasToken = !!getAuthToken();
    if (hasToken) {
      try {
        await apiAdmin.approveAgency(id);
      } catch {
        agencyDB.update(id, { status: 'approved' });
      }
    } else {
      agencyDB.update(id, { status: 'approved' });
    }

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

    toast.success('Agency approved');
    await loadData();
  };

  const handleRejectAgency = async (id: string) => {
    const hasToken = !!getAuthToken();
    if (hasToken) {
      try {
        await apiAdmin.rejectAgency(id);
      } catch {
        agencyDB.update(id, { status: 'rejected' });
      }
    } else {
      agencyDB.update(id, { status: 'rejected' });
    }
    toast.success('Agency rejected');
    await loadData();
  };

  const COLORS = ['#0F4C2A', '#C9A84C', '#16A34A', '#DC2626'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <motion.div
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={itemVariants} className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-glow-primary">
          <TrendingUp className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-heading text-2xl font-bold text-dark">Admin Dashboard</h1>
          <p className="text-sm text-neutral">System overview and management</p>
        </div>
      </motion.div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Guides" value={stats.totalGuides} subtitle={`${stats.pendingGuides} pending approval`} icon={Users} color="primary" index={0} />
        <StatCard title="Total Agencies" value={stats.totalAgencies} subtitle={`${stats.pendingAgencies} pending approval`} icon={Building2} color="accent" index={1} />
        <StatCard title="Active Jobs" value={stats.activeJobs} icon={Briefcase} color="warning" index={2} />
        <StatCard title="Completed Tours" value={stats.completedAllocations} icon={CheckCircle} color="success" index={3} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants} className="bg-white rounded-2xl p-5 shadow-card border border-black/5 hover:shadow-elevated transition-all duration-300">
          <h3 className="font-heading font-semibold text-dark mb-4 text-base">Job Status Breakdown</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={jobStatusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6B7280' }} />
              <YAxis tick={{ fontSize: 12, fill: '#6B7280' }} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }} />
              <Bar dataKey="value" fill="#0F4C2A" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-white rounded-2xl p-5 shadow-card border border-black/5 hover:shadow-elevated transition-all duration-300">
          <h3 className="font-heading font-semibold text-dark mb-4 text-base">Allocation Status</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={allocStatusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {allocStatusData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Pending Approvals */}
      {(pendingGuides.length > 0 || pendingAgencies.length > 0) && (
        <motion.div variants={itemVariants} className="bg-white rounded-2xl shadow-card border border-black/5 overflow-hidden hover:shadow-elevated transition-all duration-300">
          <div className="p-4 border-b border-black/5">
            <h2 className="font-heading font-semibold text-lg">Pending Approvals</h2>
          </div>
          <div className="p-4 space-y-3">
            {pendingGuides.slice(0, 3).map(guide => (
              <div key={guide.id} className="flex items-center justify-between p-3 bg-cream/50 rounded-xl hover:bg-cream transition-colors duration-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center ring-1 ring-primary/10">
                    <span className="text-sm font-bold text-primary">{guide.name?.charAt(0)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-dark">{guide.name}</p>
                    <p className="text-xs text-neutral">{guide.district} — Guide</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="h-8 bg-success hover:bg-success/90 text-white text-xs rounded-lg shadow-sm" onClick={() => handleApproveGuide(guide.id)}>
                    <UserCheck className="w-3.5 h-3.5 mr-1" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 border-danger/20 text-danger hover:bg-danger/10 text-xs rounded-lg" onClick={() => handleRejectGuide(guide.id)}>
                    <UserX className="w-3.5 h-3.5 mr-1" /> Reject
                  </Button>
                </div>
              </div>
            ))}
            {pendingAgencies.slice(0, 3).map(agency => (
              <div key={agency.id} className="flex items-center justify-between p-3 bg-cream/50 rounded-xl hover:bg-cream transition-colors duration-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent/10 to-accent/5 flex items-center justify-center ring-1 ring-accent/10">
                    <span className="text-sm font-bold text-accent-dark">{agency.agencyName?.charAt(0)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-dark">{agency.agencyName}</p>
                    <p className="text-xs text-neutral">{agency.district} — Agency</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="h-8 bg-success hover:bg-success/90 text-white text-xs rounded-lg shadow-sm" onClick={() => handleApproveAgency(agency.id)}>
                    <UserCheck className="w-3.5 h-3.5 mr-1" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 border-danger/20 text-danger hover:bg-danger/10 text-xs rounded-lg" onClick={() => handleRejectAgency(agency.id)}>
                    <UserX className="w-3.5 h-3.5 mr-1" /> Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-black/5 text-center">
            <Button variant="ghost" size="sm" onClick={() => navigate('/admin/guides')} className="text-primary text-xs hover:bg-primary/10 rounded-lg">
              View All Pending
            </Button>
          </div>
        </motion.div>
      )}

      {/* Quick links */}
      <motion.div variants={itemVariants} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Button
          variant="outline"
          className="h-auto py-4 flex items-center gap-3 border-black/5 hover:bg-cream/80 transition-all duration-200"
          onClick={() => navigate('/admin/admins')}
        >
          <Shield className="w-5 h-5 text-primary" />
          <div className="text-left">
            <p className="text-sm font-semibold text-dark">Manage Admins</p>
            <p className="text-[10px] text-neutral">Add or remove admin users</p>
          </div>
        </Button>
        <Button
          variant="outline"
          className="h-auto py-4 flex items-center gap-3 border-black/5 hover:bg-cream/80 transition-all duration-200"
          onClick={() => navigate('/admin/guides')}
        >
          <Users className="w-5 h-5 text-primary" />
          <div className="text-left">
            <p className="text-sm font-semibold text-dark">Manage Guides</p>
            <p className="text-[10px] text-neutral">Review and approve guides</p>
          </div>
        </Button>
        <Button
          variant="outline"
          className="h-auto py-4 flex items-center gap-3 border-black/5 hover:bg-cream/80 transition-all duration-200"
          onClick={() => navigate('/admin/reports')}
        >
          <TrendingUp className="w-5 h-5 text-primary" />
          <div className="text-left">
            <p className="text-sm font-semibold text-dark">Reports</p>
            <p className="text-[10px] text-neutral">View system reports</p>
          </div>
        </Button>
        <Button
          variant="outline"
          className="h-auto py-4 flex items-center gap-3 border-black/5 hover:bg-cream/80 transition-all duration-200"
          onClick={() => navigate('/admin/system-check')}
        >
          <CheckCircle className="w-5 h-5 text-primary" />
          <div className="text-left">
            <p className="text-sm font-semibold text-dark">System Check</p>
            <p className="text-[10px] text-neutral">Verify system status</p>
          </div>
        </Button>
      </motion.div>
    </motion.div>
  );
}
