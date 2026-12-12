import React, { useState, useEffect, useCallback } from 'react';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import { isLoggedIn } from './authGuard';

export default function DishReviewsModal({ dish, onClose }) {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchReviews = useCallback(async () => {
    if (!dish?.fid) return;
    setLoading(true);
    try {
      const res = await axiosInstance.get(`/reviews/food/${encodeURIComponent(dish.fid)}`);
      setReviews(Array.isArray(res.data?.reviews) ? res.data.reviews : []);
      setAverageRating(Number(res.data?.averageRating || 0));
      setTotalReviews(Number(res.data?.totalReviews || 0));
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [dish]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isLoggedIn()) {
      toast.error('Please sign in to submit a review');
      return;
    }
    if (!comment.trim()) {
      toast.error('Please share a quick note about the dish');
      return;
    }
    setSubmitting(true);
    try {
      await axiosInstance.post('/reviews/add', {
        fid: dish.fid,
        rating,
        comment: comment.trim(),
      });
      toast.success('Thank you! Your review has been published.');
      setComment('');
      setRating(5);
      fetchReviews();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not post review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!dish) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface-container-lowest rounded-3xl border border-surface-dim/60 w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-surface-dim/50 flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-clay-terracotta">
              Guest Reviews &amp; Ratings
            </span>
            <h3 className="font-headline-sm text-lg font-bold text-on-surface">{dish.fname}</h3>
            <p className="text-xs text-on-surface-variant mt-0.5">
              {totalReviews > 0
                ? `${averageRating.toFixed(1)} ★ across ${totalReviews} review${totalReviews === 1 ? '' : 's'}`
                : 'No guest reviews yet — be the first to review!'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reviews"
            className="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-dim flex items-center justify-center text-on-surface-variant cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <div className="py-8 text-center text-xs text-on-surface-variant">Loading reviews...</div>
          ) : reviews.length === 0 ? (
            <div className="py-6 text-center text-xs text-on-surface-variant bg-surface-container-low rounded-2xl border border-surface-dim/40">
              No reviews posted for this dish yet.
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-dim/40 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-on-surface">{rev.uname || 'Patron'}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-800 text-white text-[11px] font-bold">
                    {rev.rating} ★
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-5 border-t border-surface-dim/50 bg-surface-container-low space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface">Rate this dish</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`px-2 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    star <= rating
                      ? 'bg-primary text-white'
                      : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {star} ★
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={isLoggedIn() ? 'Share flavor, texture, or portion notes...' : 'Sign in to post a review'}
              className="flex-1 bg-surface-container-lowest border border-surface-dim rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-charcoal-ink hover:bg-black text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
