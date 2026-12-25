import { useEffect, useReducer } from 'react';
import { useAuth } from '@/context/AuthContext';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { agencyDB, jobDB, allocationDB, ensureSeededAccounts } from '@/services/mockDatabase';
import { Briefcase, ClipboardList, CheckCircle, Clock, ArrowRight, Compass } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const } }
};

export function AgencyDashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [, forceUpdate] = useReducer(x => x + 1, 0);
  // Poll every 5s to reflect guide responses (accept/reject) in real-time
  useEffect(() => {
    const id = setInterval(forceUpdate, 5000);
    return () => clearInterval(id);
  }, []);

  let agency = agencyDB.getByUserId(currentUser?.id || '');
  if (!agency && currentUser?.id) {
    ensureSeededAccounts();
    agency = agencyDB.getByUserId(currentUser.id);
  }

  if (!agency) {
    return <EmptyState title="Profile not found" message="Your agency profile could not be loaded." />;
  }

  const jobs = jobDB.getByAgencyId(agency.id);
  const allocations = allocationDB.getByAgencyId(agency.id);

  const activeJobs = jobs.filter(j => j.status === 'open').length;
  const completedTours = jobs.filter(j => j.status === 'completed').length;
  const pendingResponses = allocations.filter(a => a.status === 'pending').length;

  const recentJobs = jobs
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return (
    <motion.div className="space-y-6" variants={containerVariants} initial="hidden" animate="visible">
      <motion.div variants={itemVariants} className="bg-gradient-to-r from-accent via-accent-light to-accent-dark rounded-2xl p-6 text-dark shadow-glow relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
            <Compass className="w-5 h-5 text-dark" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-bold mb-0.5">Welcome, {agency.agencyName}!</h1>
            <p className="text-dark/70 text-sm">Manage your tour postings and find the best guides</p>
          </div>
        </div>
      </motion.div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Jobs Posted" value={jobs.length} icon={Briefcase} color="primary" index={0} />
        <StatCard title="Active Open Jobs" value={activeJobs} icon={ClipboardList} color="accent" index={1} />
        <StatCard title="Completed Tours" value={completedTours} icon={CheckCircle} color="success" index={2} />
        <StatCard title="Pending Responses" value={pendingResponses} icon={Clock} color="warning" index={3} />
      </div>

      <motion.div variants={itemVariants} className="flex flex-wrap gap-3">
        <Button onClick={() => navigate('/agency/post-tour')} className="bg-primary hover:bg-primary-light text-white shadow-glow-primary rounded-xl">
          Post New Tour <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
        <Button variant="outline" onClick={() => navigate('/agency/my-postings')} className="border-primary/20 text-primary hover:bg-primary/5 hover:border-primary/40 rounded-xl shadow-sm">
          View All Postings <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </motion.div>

      <motion.div variants={itemVariants} className="bg-white rounded-2xl shadow-card border border-black/5 overflow-hidden hover:shadow-elevated transition-all duration-300">
        <div className="p-4 border-b border-black/5 flex items-center justify-between">
          <h2 className="font-heading font-semibold text-lg">Recent Job Postings</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/agency/my-postings')} className="text-primary hover:bg-primary/10 rounded-lg">
            View All
          </Button>
        </div>
        {recentJobs.length === 0 ? (
          <EmptyState
            title="No job postings yet"
            message="Create your first tour posting to find guides."
            actionLabel="Post a Tour"
            actionHref="/agency/post-tour"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-cream/60">
                <tr>
                  <th className="text-left text-xs font-semibold text-neutral uppercase px-4 py-3">Title</th>
                  <th className="text-left text-xs font-semibold text-neutral uppercase px-4 py-3">Destination</th>
                  <th className="text-left text-xs font-semibold text-neutral uppercase px-4 py-3">Dates</th>
                  <th className="text-left text-xs font-semibold text-neutral uppercase px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentJobs.map(job => (
                  <tr key={job.id} className="border-t border-black/5 hover:bg-cream/40 cursor-pointer transition-colors duration-200" onClick={() => navigate('/agency/my-postings')}>
                    <td className="px-4 py-3.5 text-sm font-semibold text-dark">{job.title}</td>
                    <td className="px-4 py-3.5 text-sm text-neutral">{job.destination}</td>
                    <td className="px-4 py-3.5 text-sm text-neutral">
                      {new Date(job.startDate).toLocaleDateString()} - {new Date(job.endDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5"><StatusBadge status={job.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
