import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mountain, Star, Send, Loader2, CheckCircle, MapPin, Calendar, Building2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { allocationDB, guideDB, jobDB, feedbackDB, agencyDB, smsFeedbackReceived } from '@/services/mockDatabase';
import { useAuth } from '@/context/AuthContext';
import { generateId } from '@/lib/id';
import { toast } from 'react-hot-toast';

export default function GuestFeedback() {
  const { allocationId, guideId } = useParams<{ allocationId?: string; guideId?: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Determine mode: allocation-based or guide-based feedback
  const allocation = allocationId ? allocationDB.getById(allocationId) : null;
  const guide = guideId
    ? guideDB.getById(guideId)
    : allocation
    ? guideDB.getById(allocation.guideId)
    : null;
  const job = allocation ? jobDB.getById(allocation.jobId) : null;
  const agency = allocation ? agencyDB.getById(allocation.agencyId) : null;
  const existingFeedback = allocationId ? feedbackDB.getByAllocationId(allocationId) : null;

  // Determine redirect path for logged-in users
  const dashboardPath = currentUser?.role === 'guide' ? '/guide/dashboard'
    : currentUser?.role === 'agency' ? '/agency/dashboard'
    : currentUser?.role === 'admin' ? '/admin/dashboard'
    : null;

  if (!guide) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center max-w-md">
          <Mountain className="w-12 h-12 text-primary mx-auto mb-4" />
          <h1 className="font-heading text-2xl font-bold text-slate-900 mb-2">Invalid Link</h1>
          <p className="text-slate-500 mb-6">This feedback link is invalid or has expired. Please ask your tour guide for a new link.</p>
          <Button onClick={() => navigate('/')} className="bg-primary hover:bg-primary-dark text-white rounded-xl">Go to Homepage</Button>
        </motion.div>
      </div>
    );
  }

  if (existingFeedback) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center px-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center max-w-md">
          <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
          <h1 className="font-heading text-2xl font-bold text-slate-900 mb-2">Feedback Already Submitted</h1>
          <p className="text-slate-500 mb-4">You have already submitted feedback for this tour. Thank you!</p>
          {dashboardPath && (
            <Button onClick={() => navigate(dashboardPath)} variant="outline" className="mt-2 border-primary/30 text-primary hover:bg-primary/5">
              <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
            </Button>
          )}
        </motion.div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center px-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center max-w-md">
          <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
          <h1 className="font-heading text-2xl font-bold text-slate-900 mb-2">Thank You!</h1>
          <p className="text-slate-500 mb-4">Your feedback has been submitted successfully. It helps {guide.name} improve their service.</p>
          {dashboardPath && (
            <Button onClick={() => navigate(dashboardPath)} variant="outline" className="mt-2 border-primary/30 text-primary hover:bg-primary/5">
              <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
            </Button>
          )}
        </motion.div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) { toast.error('Please enter your name'); return; }
    if (rating === 0) { toast.error('Please select a rating'); return; }
    if (!comment.trim()) { toast.error('Please leave a comment'); return; }

    setLoading(true);
    await new Promise(r => setTimeout(r, 800));

    const fb = feedbackDB.create({
      id: generateId('fb'),
      guideId: guide.id,
      guideName: guide.name,
      allocationId: allocation?.id || 'general',
      jobTitle: job?.title || 'General Feedback',
      agencyName: agency?.agencyName || allocation?.agencyName || '',
      guestName: guestName.trim(),
      guestEmail: guestEmail.trim(),
      rating,
      comment: comment.trim(),
      createdAt: new Date(),
    });

    // Send SMS notification to guide about the new feedback
    smsFeedbackReceived(guide, fb);

    setLoading(false);
    setSubmitted(true);
    toast.success('Thank you for your feedback!');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-accent/5 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="w-full max-w-lg relative z-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 mb-4">
            <Mountain className="w-8 h-8 text-primary" />
            <span className="font-heading font-bold text-2xl text-primary">GUIDER-LANKA</span>
          </div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Rate Your Guide</h1>
          <p className="text-slate-500 text-sm mt-1">Share your experience to help other travelers</p>
        </div>

        {/* Guide Info Card */}
        <motion.div className="bg-white/80 backdrop-blur-xl rounded-2xl p-5 shadow-elevated border border-slate-200/60 mb-4" whileHover={{ y: -2 }} transition={{ type: 'spring', stiffness: 300, damping: 25 }}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">
              {guide.name.charAt(0)}
            </div>
            <div>
              <h2 className="font-heading font-semibold text-slate-900">{guide.name}</h2>
              <p className="text-sm text-slate-500">Licensed Tour Guide</p>
            </div>
          </div>
          <div className="space-y-2 text-sm text-slate-500">
            {job ? (
              <>
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary" />
                  <span>{agency?.agencyName || allocation?.agencyName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span>{job.title} — {job.destination}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span>{new Date(allocation!.startDate).toLocaleDateString()} — {new Date(allocation!.endDate).toLocaleDateString()}</span>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" />
                <span>{guide.district} District • {guide.languages.join(', ')}</span>
              </div>
            )}
          </div>
        </motion.div>

        {/* Feedback Form */}
        <motion.form onSubmit={handleSubmit} className="bg-white/80 backdrop-blur-xl rounded-2xl p-6 shadow-elevated border border-slate-200/60 space-y-5" whileHover={{ y: -2 }} transition={{ type: 'spring', stiffness: 300, damping: 25 }}>
          <div className="text-center">
            <Label className="text-sm font-medium mb-2 block">Your Rating *</Label>
            <div className="flex justify-center gap-1">
              {[1, 2, 3, 4, 5].map(star => (
                <button key={star} type="button" className="p-1 transition-transform hover:scale-110"
                  onMouseEnter={() => setHoverRating(star)} onMouseLeave={() => setHoverRating(0)} onClick={() => setRating(star)}>
                  <Star className={`w-10 h-10 transition-colors ${star <= (hoverRating || rating) ? 'text-accent fill-accent' : 'text-slate-300'}`} />
                </button>
              ))}
            </div>
            {rating > 0 && <p className="text-sm text-slate-500 mt-2">{['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][rating]}</p>}
          </div>

          <div>
            <Label className="text-sm font-medium">Your Name *</Label>
            <Input className="mt-1.5" placeholder="Enter your full name" value={guestName} onChange={e => setGuestName(e.target.value)} />
          </div>

          <div>
            <Label className="text-sm font-medium">Email (optional)</Label>
            <Input className="mt-1.5" type="email" placeholder="your@email.com" value={guestEmail} onChange={e => setGuestEmail(e.target.value)} />
          </div>

          <div>
            <Label className="text-sm font-medium">Your Feedback *</Label>
            <textarea className="mt-1.5 w-full min-h-[100px] rounded-input border border-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              placeholder="Tell us about your experience with this guide..." value={comment} onChange={e => setComment(e.target.value)} />
          </div>

          <Button type="submit" className="w-full bg-primary hover:bg-primary-dark text-white h-10 shadow-glow hover:shadow-glow-lg transition-all duration-300 hover:-translate-y-0.5" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Send className="w-4 h-4 mr-1" /> Submit Feedback</>}
          </Button>
        </motion.form>
      </motion.div>
    </div>
  );
}
