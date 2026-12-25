import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { useSearchParams } from 'react-router-dom';
import { guideDB, allocationDB, notificationDB, jobDB, feedbackDB, rollOverToNextGuide } from '@/services/mockDatabase';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle, XCircle, MapPin, Calendar, DollarSign, Link as LinkIcon, Send, Clock } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { generateId } from '@/lib/id';

/** Live countdown timer for offer expiry. */
function OfferCountdown({ expiry }: { expiry?: Date | null }) {
  const calcRemaining = useCallback(() => {
    if (!expiry) return null;
    const diff = new Date(expiry).getTime() - Date.now();
    if (diff <= 0) return { hours: 0, minutes: 0, seconds: 0, expired: true };
    return {
      hours: Math.floor(diff / 3_600_000),
      minutes: Math.floor((diff % 3_600_000) / 60_000),
      seconds: Math.floor((diff % 60_000) / 1000),
      expired: false,
    };
  }, [expiry]);

  const [remaining, setRemaining] = useState(calcRemaining);

  useEffect(() => {
    setRemaining(calcRemaining());
    const interval = setInterval(() => setRemaining(calcRemaining()), 1000);
    return () => clearInterval(interval);
  }, [calcRemaining]);

  if (!remaining) return null;
  if (remaining.expired) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-danger bg-danger/5 px-3 py-1.5 rounded-lg">
        <Clock className="w-3.5 h-3.5" />
        <span className="font-medium">Offer expired</span>
      </div>
    );
  }

  const isUrgent = remaining.hours === 0 && remaining.minutes < 15;
  return (
    <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg ${
      isUrgent
        ? 'text-danger bg-danger/5 animate-pulse'
        : 'text-amber bg-amber/5'
    }`}>
      <Clock className="w-3.5 h-3.5" />
      <span className="font-medium">
        {remaining.hours > 0 && `${remaining.hours}h `}
        {remaining.minutes.toString().padStart(2, '0')}m {remaining.seconds.toString().padStart(2, '0')}s
      </span>
      <span className="opacity-60">remaining</span>
    </div>
  );
}

export function GuideJobs() {
  const [searchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const guide = guideDB.getByUserId(currentUser?.id || '');
  const highlightJobId = searchParams.get('jobId');
  const highlightedRef = useRef<HTMLDivElement>(null);
  const [confirmAction, setConfirmAction] = useState<{ id: string; action: 'accept' | 'reject' } | null>(null);

  const [activeTab, setActiveTab] = useState<string>(() => {
    if (highlightJobId && guide) {
      const all = allocationDB.getByGuideId(guide.id);
      const found = all.find(a => a.jobId === highlightJobId);
      if (found) return found.status;
    }
    // Default to 'offered' tab if there are active offers
    if (guide && allocationDB.getByGuideId(guide.id).some(a => a.status === 'offered')) {
      return 'offered';
    }
    return 'pending';
  });

  useEffect(() => {
    if (!highlightedRef.current) return;
    const timer = setTimeout(() => {
      highlightedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
    return () => clearTimeout(timer);
  }, [activeTab, highlightJobId]);

  if (!guide) return <EmptyState title="Profile not found" message="Could not load your profile." />;

  const allocations = allocationDB.getByGuideId(guide.id);

  const offeredJobs = allocations.filter(a => a.status === 'offered');
  const appliedJobs = allocations.filter(a => a.status === 'applied');
  const pendingJobs = allocations.filter(a => a.status === 'pending');
  const confirmedJobs = allocations.filter(a => a.status === 'confirmed');
  const completedJobs = allocations.filter(a => a.status === 'completed');
  const rejectedJobs = allocations.filter(a => ['rejected', 'declined', 'expired'].includes(a.status));

  const handleAccept = (id: string) => {
    const alloc = allocationDB.getById(id);
    if (!alloc) {
      toast.error('Offer no longer available.');
      setConfirmAction(null);
      return;
    }

    // Race condition guard: check if another guide already accepted this job
    const existingConfirms = allocationDB.getAll().filter(
      a => a.jobId === alloc.jobId && a.status === 'confirmed' && a.id !== id
    );

    if (existingConfirms.length > 0) {
      // Another guide already accepted — cancel this offer
      allocationDB.update(id, { status: 'cancelled' });
      notificationDB.create({
        id: generateId('notif'),
        recipientId: alloc.guideId,
        recipientRole: 'guide',
        title: 'Offer Cancelled',
        message: `Sorry, another guide has already accepted the tour "${alloc.jobTitle}". The position is no longer available.`,
        type: 'warning',
        isRead: false,
        createdAt: new Date(),
      });
      toast.error('This job was already accepted by another guide.');
      setConfirmAction(null);
      return;
    }

    // Guard against double-booking: check if the guide already has a confirmed tour on these dates
    const jobStart = new Date(alloc.startDate);
    const jobEnd = new Date(alloc.endDate);
    
    const overlappingTour = allocationDB.getAll().find(
      a => a.guideId === guide.id && a.status === 'confirmed' && a.id !== id &&
      (new Date(a.startDate) <= jobEnd && new Date(a.endDate) >= jobStart)
    );

    if (overlappingTour) {
      toast.error(`You already have a confirmed tour (${overlappingTour.jobTitle}) during these dates.`);
      setConfirmAction(null);
      return;
    }

    // First valid accept — confirm this allocation
    allocationDB.update(id, { status: 'confirmed' });
    const updatedAlloc = allocationDB.getById(id);
    if (updatedAlloc) {
      jobDB.update(updatedAlloc.jobId, { status: 'assigned' });

      // Cancel any other pending/offered allocations for this job
      const otherOffers = allocationDB.getAll().filter(
        a => a.jobId === updatedAlloc.jobId && a.id !== id && ['offered', 'pending'].includes(a.status)
      );
      for (const other of otherOffers) {
        allocationDB.update(other.id, { status: 'cancelled' });
        notificationDB.create({
          id: generateId('notif'),
          recipientId: other.guideId,
          recipientRole: 'guide',
          title: 'Offer Cancelled',
          message: `The tour "${updatedAlloc.jobTitle}" has been assigned to another guide.`,
          type: 'warning',
          isRead: false,
          createdAt: new Date(),
        });
      }

      // Notify agency
      notificationDB.create({
        id: generateId('notif'),
        recipientId: updatedAlloc.agencyId,
        recipientRole: 'agency',
        title: 'Guide Accepted',
        message: `Guide ${guide.name} has accepted your tour ${updatedAlloc.jobTitle}. Your booking is confirmed.`,
        type: 'success',
        isRead: false,
        createdAt: new Date(),
      });
    }
    toast.success('Job accepted successfully!');
    setConfirmAction(null);
    setActiveTab('confirmed');
  };

  const handleReject = (id: string) => {
    const alloc = allocationDB.getById(id);
    if (alloc) {
      // Mark as declined
      allocationDB.update(id, { status: 'declined' });

      // Notify agency about the decline
      const job = jobDB.getById(alloc.jobId);

      // Auto-roll to the next ranked guide
      if (job) {
        const nextOffer = rollOverToNextGuide(job, alloc.offerRound || 1);
        if (nextOffer) {
          notificationDB.create({
            id: generateId('notif'),
            recipientId: alloc.agencyId,
            recipientRole: 'agency',
            title: 'Guide Declined — Auto-Rolled',
            message: `Guide ${guide.name} declined tour ${alloc.jobTitle}. Auto-rolled to ${nextOffer.guideName} (Round ${nextOffer.offerRound}).`,
            type: 'warning',
            isRead: false,
            createdAt: new Date(),
          });
          toast.success('Job declined — next guide has been offered the tour');
        } else {
          // Pool exhausted — keep job open for agency to handle
          jobDB.update(job.id, { status: 'open' });
          notificationDB.create({
            id: generateId('notif'),
            recipientId: alloc.agencyId,
            recipientRole: 'agency',
            title: 'All Guides Declined',
            message: `All ${alloc.offerRound} ranked guides have declined tour "${alloc.jobTitle}". The job is now open for you to review and select manually.`,
            type: 'warning',
            isRead: false,
            createdAt: new Date(),
          });
          toast('No more eligible guides. The job is open for agency review.', { icon: '📋' });
        }
      } else {
        notificationDB.create({
          id: generateId('notif'),
          recipientId: alloc.agencyId,
          recipientRole: 'agency',
          title: 'Guide Declined',
          message: `Guide ${guide.name} has declined your tour ${alloc.jobTitle}. Please review and select another guide.`,
          type: 'warning',
          isRead: false,
          createdAt: new Date(),
        });
      }
    }
    setConfirmAction(null);
    setActiveTab('rejected');
  };

  const JobCard = ({ alloc }: { alloc: typeof allocations[0] }) => {
    const job = jobDB.getById(alloc.jobId);
    const isHighlighted = highlightJobId === alloc.jobId;
    const cardRef = isHighlighted ? highlightedRef : undefined;
    return (
      <motion.div
        ref={cardRef}
        className={`bg-white rounded-2xl p-5 shadow-elevated border ${isHighlighted ? 'ring-2 ring-primary border-primary' : 'border-slate-200/60'}`}
        whileHover={{ y: -3 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      >
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="font-heading font-semibold text-slate-900">{alloc.jobTitle}</h3>
            <p className="text-sm text-slate-500">{alloc.agencyName}</p>
          </div>
          <StatusBadge status={alloc.status} />
        </div>
        <div className="space-y-2 text-sm text-slate-500 mb-4">
          <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-primary" /> {job?.destination}, {job?.district}</div>
          <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-primary" /> {new Date(alloc.startDate).toLocaleDateString()} - {new Date(alloc.endDate).toLocaleDateString()}</div>
          {job?.budget && <div className="flex items-center gap-2"><DollarSign className="w-4 h-4 text-primary" /> {job.budget}</div>}
        </div>
        {job?.requirements && (
          <p className="text-xs text-slate-500 mb-3 bg-slate-50/80 p-2 rounded-lg">{job.requirements}</p>
        )}
        {alloc.status === 'pending' && (
          <div className="flex gap-2">
            <Button
              size="sm"
              className="flex-1 bg-success hover:bg-success/90 text-white shadow-sm hover:shadow-glow transition-all duration-300 hover:-translate-y-0.5"
              onClick={() => setConfirmAction({ id: alloc.id, action: 'accept' })}
            >
              <CheckCircle className="w-4 h-4 mr-1" /> Accept
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1 border-danger text-danger hover:bg-danger/10 hover:shadow-sm transition-all duration-300 hover:-translate-y-0.5"
              onClick={() => setConfirmAction({ id: alloc.id, action: 'reject' })}
            >
              <XCircle className="w-4 h-4 mr-1" /> Reject
            </Button>
          </div>
        )}
        {alloc.status === 'offered' && (
          <>
            <OfferCountdown expiry={alloc.offerExpiry} />
            <div className="flex gap-2 mt-2">
              <Button
                size="sm"
                className="flex-1 bg-success hover:bg-success/90 text-white shadow-sm hover:shadow-glow transition-all duration-300 hover:-translate-y-0.5"
                onClick={() => setConfirmAction({ id: alloc.id, action: 'accept' })}
              >
                <CheckCircle className="w-4 h-4 mr-1" /> Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 border-danger text-danger hover:bg-danger/10 hover:shadow-sm transition-all duration-300 hover:-translate-y-0.5"
                onClick={() => setConfirmAction({ id: alloc.id, action: 'reject' })}
              >
                <XCircle className="w-4 h-4 mr-1" /> Reject
              </Button>
            </div>
          </>
        )}
        {alloc.status === 'applied' && (
          <div className="flex items-center gap-2 text-xs text-primary bg-primary/5 px-3 py-2 rounded-lg">
            <Send className="w-3.5 h-3.5" /> Waiting for agency response
          </div>
        )}
        {alloc.status === 'completed' && (
          <div className="mt-3 pt-3 border-t border-slate-100">
            {feedbackDB.getByAllocationId(alloc.id) ? (
              <div className="flex items-center gap-2 text-sm text-success bg-success/5 px-3 py-2 rounded-lg">
                <CheckCircle className="w-4 h-4" /> Feedback received — thank you!
              </div>
            ) : (
              <div>
                <p className="text-xs text-slate-500 mb-2">Share feedback link with your guest:</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full border-primary/20 text-primary hover:bg-primary/5"
                  onClick={() => {
                    const url = `${window.location.origin}/#/feedback/${alloc.id}`;
                    navigator.clipboard.writeText(url).then(() => toast.success('Feedback link copied!')).catch(() => toast.success(`Link: ${url}`));
                  }}
                >
                  <LinkIcon className="w-3.5 h-3.5 mr-1" /> Copy Feedback Link
                </Button>
              </div>
            )}
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      <h1 className="font-heading text-2xl font-bold text-slate-900">My Jobs</h1>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white border border-slate-200 shadow-sm rounded-xl flex-wrap h-auto py-1 px-1">
          <TabsTrigger value="offered" className="relative">
            Offers ({offeredJobs.length})
            {offeredJobs.length > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-danger rounded-full animate-pulse" />
            )}
          </TabsTrigger>
          <TabsTrigger value="applied">Applied ({appliedJobs.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({pendingJobs.length})</TabsTrigger>
          <TabsTrigger value="confirmed">Confirmed ({confirmedJobs.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({completedJobs.length})</TabsTrigger>
          <TabsTrigger value="rejected">Declined ({rejectedJobs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="offered" className="mt-4">
          {offeredJobs.length === 0 ? (
            <EmptyState title="No active offers" message="New job offers will appear here with a countdown timer." />
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {offeredJobs.map(j => <JobCard key={j.id} alloc={j} />)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="applied" className="mt-4">
          {appliedJobs.length === 0 ? (
            <EmptyState title="No applied jobs" message="Applied tours will appear here while waiting for the agency response." />
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {appliedJobs.map(j => <JobCard key={j.id} alloc={j} />)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="pending" className="mt-4">
          {pendingJobs.length === 0 ? (
            <EmptyState title="No pending jobs" message="New job offers will appear here." />
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {pendingJobs.map(j => <JobCard key={j.id} alloc={j} />)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="confirmed" className="mt-4">
          {confirmedJobs.length === 0 ? (
            <EmptyState title="No confirmed jobs" message="Confirmed bookings will appear here." />
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {confirmedJobs.map(j => <JobCard key={j.id} alloc={j} />)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="mt-4">
          {completedJobs.length === 0 ? (
            <EmptyState title="No completed jobs" message="Completed tours will appear here." />
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {completedJobs.map(j => <JobCard key={j.id} alloc={j} />)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="rejected" className="mt-4">
          {rejectedJobs.length === 0 ? (
            <EmptyState title="No rejected jobs" message="Rejected offers will appear here." />
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {rejectedJobs.map(j => <JobCard key={j.id} alloc={j} />)}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={() => setConfirmAction(null)}
        title={confirmAction?.action === 'accept' ? 'Accept Job?' : 'Reject Job?'}
        description={confirmAction?.action === 'accept' ? 'Are you sure you want to accept this job?' : 'Are you sure you want to reject this job?'}
        confirmLabel={confirmAction?.action === 'accept' ? 'Accept' : 'Reject'}
        onConfirm={() => confirmAction && (confirmAction.action === 'accept' ? handleAccept(confirmAction.id) : handleReject(confirmAction.id))}
        variant={confirmAction?.action === 'reject' ? 'danger' : 'default'}
      />
    </motion.div>
  );
}
