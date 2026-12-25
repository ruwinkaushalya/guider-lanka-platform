// @ts-nocheck
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getAuthToken } from '@/services/authToken';
import { apiAdmin } from '@/services/api';
import { Star, Search, Trash2, MessageSquare, User, Calendar, AlertTriangle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { feedbackDB } from '@/services/mockDatabase';

interface Review {
  id: string;
  guideId: string;
  guideName: string;
  jobTitle: string;
  agencyName: string;
  guestName: string;
  guestEmail: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export function ManageReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState<number>(0);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [_setSelectedReview] = useState<Review | null>(null);

  const loadReviews = async () => {
    const hasToken = !!getAuthToken();
    if (hasToken) {
      try {
        const res = await apiAdmin.getReviews();
        setReviews(res.reviews || []);
        setLoading(false);
        return;
      } catch {
        // Fallback
      }
    }
    // Fallback to localStorage
    const localFeedback = feedbackDB.getAll();
    setReviews(localFeedback.map(f => ({
      id: f.id,
      guideId: f.guideId,
      guideName: f.guideName,
      jobTitle: f.jobTitle,
      agencyName: f.agencyName,
      guestName: f.guestName,
      guestEmail: f.guestEmail,
      rating: f.rating,
      comment: f.comment,
      createdAt: f.createdAt.toISOString(),
    })));
    setLoading(false);
  };

  useEffect(() => { loadReviews(); }, []);

  const handleDelete = async (id: string) => {
    const hasToken = !!getAuthToken();
    try {
      if (hasToken) {
        await apiAdmin.deleteReview(id);
      }
      toast.success('Review deleted');
      setDeleteConfirm(null);
      await loadReviews();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to delete');
    }
  };

  const filteredReviews = reviews.filter(r => {
    const matchesSearch = r.guestName?.toLowerCase().includes(search.toLowerCase()) ||
      r.guideName?.toLowerCase().includes(search.toLowerCase()) ||
      r.comment?.toLowerCase().includes(search.toLowerCase());
    const matchesRating = ratingFilter === 0 || r.rating === ratingFilter;
    return matchesSearch && matchesRating;
  });

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : '0.0';

  const ratingDistribution = [0, 0, 0, 0, 0];
  reviews.forEach(r => { if (r.rating >= 1 && r.rating <= 5) ratingDistribution[r.rating - 1]++; });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center shadow-glow">
          <Star className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-heading text-2xl font-bold text-dark">Reviews & Ratings</h1>
          <p className="text-sm text-neutral">Manage tourist feedback and guide ratings</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 shadow-elevated border border-black/5 text-center">
          <p className="text-2xl font-bold text-primary font-heading">{reviews.length}</p>
          <p className="text-xs text-neutral mt-1">Total Reviews</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-elevated border border-black/5 text-center">
          <p className="text-2xl font-bold text-accent-dark font-heading">{avgRating}</p>
          <p className="text-xs text-neutral mt-1">Average Rating</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-elevated border border-black/5 text-center">
          <p className="text-2xl font-bold text-success font-heading">{ratingDistribution[4]}</p>
          <p className="text-xs text-neutral mt-1">5-Star Reviews</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-elevated border border-black/5 text-center">
          <p className="text-2xl font-bold text-danger font-heading">{ratingDistribution[0] + ratingDistribution[1]}</p>
          <p className="text-xs text-neutral mt-1">Low Ratings (1-2)</p>
        </div>
      </div>

      {/* Rating Distribution */}
      <div className="bg-white rounded-2xl p-5 shadow-elevated border border-black/5">
        <h3 className="font-heading font-semibold text-sm text-dark mb-3">Rating Distribution</h3>
        <div className="space-y-2">
          {[5, 4, 3, 2, 1].map(star => {
            const count = ratingDistribution[star - 1];
            const max = Math.max(...ratingDistribution, 1);
            return (
              <div key={star} className="flex items-center gap-3">
                <span className="text-sm text-dark w-12 flex items-center gap-1">
                  {star} <Star className="w-3 h-3 text-amber fill-amber" />
                </span>
                <div className="flex-1 h-5 bg-cream rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber to-amber/70 rounded-full transition-all duration-500"
                    style={{ width: `${(count / max) * 100}%` }}
                  />
                </div>
                <span className="text-sm text-neutral w-8 text-right">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral" />
          <Input
            placeholder="Search by guest, guide, or comment..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-10"
          />
        </div>
        <select
          value={ratingFilter}
          onChange={e => setRatingFilter(Number(e.target.value))}
          className="h-10 rounded-xl border border-black/10 bg-white px-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm min-w-[140px]"
        >
          <option value={0}>All Ratings</option>
          <option value={5}>★★★★★ (5)</option>
          <option value={4}>★★★★☆ (4)</option>
          <option value={3}>★★★☆☆ (3)</option>
          <option value={2}>★★☆☆☆ (2)</option>
          <option value={1}>★☆☆☆☆ (1)</option>
        </select>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-black/5">
          <MessageSquare className="w-12 h-12 text-neutral/30 mx-auto mb-3" />
          <p className="text-sm text-neutral">No reviews found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReviews.map(review => (
            <motion.div
              key={review.id}
              layout
              className="bg-white rounded-2xl p-5 shadow-elevated border border-black/5 hover:shadow-lg transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1">
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-accent-dark">
                      {review.guestName?.charAt(0)?.toUpperCase() || '?'}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-dark">{review.guestName}</p>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star key={star} className={`w-3.5 h-3.5 ${star <= review.rating ? 'text-amber fill-amber' : 'text-neutral/30'}`} />
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-neutral mt-1">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        Guide: {review.guideName}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {review.jobTitle && (
                      <p className="text-xs text-primary/70 mt-0.5">Job: {review.jobTitle}</p>
                    )}
                    <p className="text-sm text-dark mt-2 leading-relaxed bg-cream/50 rounded-xl p-3">
                      "{review.comment}"
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-danger hover:bg-danger/10 flex-shrink-0"
                  onClick={() => setDeleteConfirm(review.id)}
                  title="Delete review"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setDeleteConfirm(null)}>
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-black/5"
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="w-12 h-12 rounded-full bg-danger/10 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6 text-danger" />
            </div>
            <h3 className="font-heading text-lg font-bold text-dark text-center mb-2">Delete Review?</h3>
            <p className="text-sm text-neutral text-center mb-6">
              This will permanently remove this review. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </Button>
              <Button className="flex-1 bg-danger hover:bg-danger/90 text-white" onClick={() => handleDelete(deleteConfirm)}>
                Delete
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
