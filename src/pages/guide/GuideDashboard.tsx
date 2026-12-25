import { useState, useEffect, useReducer } from 'react';
import { useAuth } from '@/context/AuthContext';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { allocationDB, guideDB, notificationDB, jobDB, feedbackDB, blockedDateDB, ensureSeededAccounts } from '@/services/mockDatabase';
import { generateId } from '@/lib/id';
import { filterEligibleGuides } from '@/lib/fairnessScoring';
import { Calendar, Bell, CheckCircle, Clock, ArrowRight, Leaf, MapPin, Briefcase, Send, Star, Award, MessageSquare, TrendingUp, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const } }
};

export function GuideDashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [, forceUpdate] = useReducer(x => x + 1, 0);
  // Poll every 5s to pick up new tours posted by agencies
  useEffect(() => {
    const id = setInterval(forceUpdate, 5000);
    return () => clearInterval(id);
  }, []);

  let guide = guideDB.getByUserId(currentUser?.id || '');

  // If guide profile not found, re-seed demo accounts (Firestore sync may have overwritten)
  if (!guide && currentUser?.id) {
    ensureSeededAccounts();
    guide = guideDB.getByUserId(currentUser.id);
  }

  const [availability, setAvailability] = useState(guide?.availabilityStatus === 'available');

  if (!guide) {
    return <EmptyState title="Profile not found" message="Your guide profile could not be loaded." />;
  }

  const allocations = allocationDB.getByGuideId(guide.id);
  const pendingCount = allocations.filter(a => a.status === 'pending').length;
  const confirmedCount = allocations.filter(a => a.status === 'confirmed').length;
  const completedCount = allocations.filter(a => a.status === 'completed').length;
  const unreadNotifications = notificationDB.getUnreadCount(guide.id);

  const recentAllocations = allocations
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // Only show tours the guide is eligible for (matches languages, specializations, availability, no overlaps)
  const allOpenJobs = jobDB.getAll().filter(j => j.status === 'open');
  const allAllocs = allocationDB.getAll();
  const allBd = blockedDateDB.getAll();

  const openJobs = allOpenJobs.filter(job =>
    filterEligibleGuides([guide], job, allAllocs, allBd).length > 0
  );

  const hasConfirmedJob = allocationDB.getByGuideId(guide.id).some(a => a.status === 'confirmed');

  const handleApply = (job: typeof allOpenJobs[0]) => {
    // Check if guide already has a confirmed job — cannot apply for others
    if (hasConfirmedJob) {
      toast.error('You already have a confirmed tour. Complete it before applying for new tours.');
      return;
    }

    // Check if already applied
    const existing = allocationDB.getByGuideId(guide.id).find(a => a.jobId === job.id);
    if (existing) {
      toast.error('You have already applied for this tour');
      return;
    }

    // Check for overlapping confirmed or applied tours
    const jobStart = new Date(job.startDate);
    const jobEnd = new Date(job.endDate);
    
    const overlappingTour = allocationDB.getByGuideId(guide.id).find(
      a => (a.status === 'confirmed' || a.status === 'applied') &&
      (new Date(a.startDate) <= jobEnd && new Date(a.endDate) >= jobStart)
    );

    if (overlappingTour) {
      toast.error(`You cannot apply: overlaps with your ${overlappingTour.status} tour (${overlappingTour.jobTitle}).`);
      return;
    }

    const allocId = generateId('alloc');
    allocationDB.create({
      id: allocId,
      jobId: job.id,
      guideId: guide.id,
      agencyId: job.agencyId,
      guideName: guide.name,
      agencyName: job.agencyName,
      jobTitle: job.title,
      status: 'applied',
      allocationDate: new Date(),
      startDate: job.startDate,
      endDate: job.endDate,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    notificationDB.create({
      id: generateId('notif'),
      recipientId: job.agencyId,
      recipientRole: 'agency',
      title: 'New Application',
      message: `${guide.name} has applied for your tour "${job.title}". Review applicants in My Postings.`,
      type: 'info',
      isRead: false,
      createdAt: new Date(),
    });

    toast.success('Application sent! The agency has been notified.');
  };

  const toggleAvailability = () => {
    const newStatus = !availability;
    setAvailability(newStatus);
    guideDB.update(guide.id, { availabilityStatus: newStatus ? 'available' : 'unavailable' });
    toast.success(newStatus ? 'You are now available' : 'You are now unavailable');
  };

  return (
    <motion.div className="space-y-6" variants={containerVariants} initial="hidden" animate="visible">
      {/* Welcome Banner */}
      <motion.div variants={itemVariants} className="bg-gradient-to-r from-primary via-primary-dark to-primary rounded-2xl p-6 text-white shadow-glow-primary relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative z-10">
          <h1 className="font-heading text-2xl font-bold mb-1">Welcome back, {guide.name}! <Leaf className="inline w-5 h-5 text-accent ml-1" /></h1>
          <p className="text-white/70 text-sm mb-4">Here&apos;s what&apos;s happening with your account</p>
          <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-xl p-3 w-fit border border-white/10">
            <span className="text-sm font-medium">Availability</span>
            <Switch checked={availability} onCheckedChange={toggleAvailability} />
            <StatusBadge status={availability ? 'available' : 'unavailable'} />
          </div>
        </div>
      </motion.div>

      {/* Achievements & Ratings Summary */}
      <motion.div variants={itemVariants} className="bg-white rounded-2xl p-5 shadow-elevated border border-slate-200/60">
        {(() => {
          const fb = feedbackDB.getByGuideId(guide.id);
          const avg = guide.averageRating;
          const ratingLabel = avg >= 4.5 ? 'Excellent' : avg >= 4 ? 'Very Good' : avg >= 3 ? 'Good' : avg > 0 ? 'Fair' : 'New Guide';
          return (
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-br from-accent/5 to-accent/10 border border-accent/15">
                <div className="w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center flex-shrink-0">
                  <Star className="w-6 h-6 text-accent-dark fill-accent" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">Average Rating</p>
                  <p className="text-xl font-heading font-bold text-slate-900">{avg > 0 ? avg.toFixed(1) : '—'} <span className="text-xs font-normal text-slate-500">/ 5</span></p>
                  <p className="text-[11px] text-accent-dark font-medium">{ratingLabel}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/guide/profile')}
                className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/15 cursor-pointer hover:shadow-md transition-shadow text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center flex-shrink-0">
                  <MessageSquare className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">Guest Reviews</p>
                  <p className="text-xl font-heading font-bold text-slate-900">{fb.length}</p>
                  <p className="text-[11px] text-primary font-medium flex items-center gap-1">
                    view all feedback <ArrowRight className="w-3 h-3" />
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-br from-success/5 to-success/10 border border-success/15">
                <div className="w-12 h-12 rounded-xl bg-success/15 flex items-center justify-center flex-shrink-0">
                  <Award className="w-6 h-6 text-success" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-slate-500 uppercase font-semibold tracking-wider">Tours Completed</p>
                  <p className="text-xl font-heading font-bold text-slate-900">{guide.totalJobsCompleted}</p>
                  <p className="text-[11px] text-success font-medium flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> keep it up
                  </p>
                </div>
              </div>
            </div>
          );
        })()}
      </motion.div>

      {/* Stats */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Jobs Completed" value={completedCount} icon={CheckCircle} color="success" index={0} />
        <StatCard title="Pending Allocations" value={pendingCount} icon={Clock} color="warning" index={1} />
        <StatCard title="Confirmed Upcoming" value={confirmedCount} icon={Calendar} color="primary" index={2} />
        <StatCard title="Unread Notifications" value={unreadNotifications} icon={Bell} color="accent" index={3} />
      </div>

      {/* Quick Actions */}
      <motion.div variants={itemVariants} className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => navigate('/guide/calendar')} className="border-primary/20 text-primary hover:bg-primary/5 hover:border-primary/40 rounded-xl shadow-sm">
          View Calendar <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
        <Button variant="outline" onClick={() => navigate('/guide/jobs')} className="border-primary/20 text-primary hover:bg-primary/5 hover:border-primary/40 rounded-xl shadow-sm">
          View All Jobs <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
        <Button variant="outline" onClick={() => navigate('/guide/profile')} className="border-primary/20 text-primary hover:bg-primary/5 hover:border-primary/40 rounded-xl shadow-sm">
          Edit Profile <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </motion.div>

      {/* Open Tour Postings — filtered for eligible guiders only */}
      {openJobs.length > 0 && (
        <motion.div variants={itemVariants} className="bg-white rounded-2xl shadow-card border border-black/5 overflow-hidden hover:shadow-elevated transition-all duration-300">
          <div className="p-4 border-b border-black/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-accent" />
              <h2 className="font-heading font-semibold text-lg">Available Tours</h2>
              <span className="bg-accent/10 text-accent text-xs font-semibold px-2 py-0.5 rounded-full">{openJobs.length}</span>
            </div>
          </div>
          <div className="divide-y divide-black/5">
            {openJobs.slice(0, 5).map(job => {
              const hasApplied = allocationDB.getByGuideId(guide.id).some(a => a.jobId === job.id);
              return (
                <div key={job.id} className="p-4 hover:bg-cream/40 transition-colors duration-200">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-heading font-semibold text-sm text-dark">{job.title}</h3>
                      <p className="text-xs text-neutral">{job.agencyName}</p>
                    </div>
                    <span className="text-xs font-medium text-primary bg-primary/5 px-2 py-1 rounded-full">{job.budget}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-neutral mb-2">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {job.destination}, {job.district}</span>
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(job.startDate).toLocaleDateString()} — {new Date(job.endDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {job.requiredLanguages.map(l => (
                      <span key={l} className="text-xs bg-primary/5 text-primary px-2 py-0.5 rounded-full">{l}</span>
                    ))}
                    {job.requiredSpecializations.map(s => (
                      <span key={s} className="text-xs bg-accent/10 text-accent-dark px-2 py-0.5 rounded-full">{s}</span>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-1">
                    {hasConfirmedJob ? (
                      <span className="text-xs font-medium text-slate-400 bg-slate-100 px-3 py-1 rounded-full flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" /> Already on a confirmed tour
                      </span>
                    ) : hasApplied ? (
                      <span className="text-xs font-medium text-success bg-success/10 px-3 py-1 rounded-full flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Applied
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleApply(job)}
                        className="text-xs border-primary/20 text-primary hover:bg-primary/5 hover:border-primary/40 rounded-full"
                      >
                        <Send className="w-3 h-3 mr-1" /> Apply
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => navigate(`/guide/jobs?jobId=${job.id}`)}
                      className="text-xs text-neutral hover:text-primary"
                    >
                      View Details
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Recent Allocations */}
      <motion.div variants={itemVariants} className="bg-white rounded-2xl shadow-card border border-black/5 overflow-hidden hover:shadow-elevated transition-all duration-300">
        <div className="p-4 border-b border-black/5 flex items-center justify-between">
          <h2 className="font-heading font-semibold text-lg">Recent Allocations</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/guide/jobs')} className="text-primary hover:bg-primary/10 rounded-lg">
            View All
          </Button>
        </div>
        {recentAllocations.length === 0 ? (
          <EmptyState title="No allocations yet" message="Your job allocations will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-cream/60">
                <tr>
                  <th className="text-left text-xs font-semibold text-neutral uppercase px-4 py-3">Job</th>
                  <th className="text-left text-xs font-semibold text-neutral uppercase px-4 py-3">Agency</th>
                  <th className="text-left text-xs font-semibold text-neutral uppercase px-4 py-3">Dates</th>
                  <th className="text-left text-xs font-semibold text-neutral uppercase px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentAllocations.map(alloc => (
                  <tr key={alloc.id} className="border-t border-black/5 hover:bg-cream/40 transition-colors duration-200">
                    <td className="px-4 py-3.5 text-sm font-semibold text-dark">{alloc.jobTitle}</td>
                    <td className="px-4 py-3.5 text-sm text-neutral">{alloc.agencyName}</td>
                    <td className="px-4 py-3.5 text-sm text-neutral">
                      {new Date(alloc.startDate).toLocaleDateString()} - {new Date(alloc.endDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5"><StatusBadge status={alloc.status} /></td>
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
