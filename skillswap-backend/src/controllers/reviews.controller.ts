import { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';

const REVIEWER_JOIN = 'reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url)';
const REVIEWEE_JOIN = 'reviewee:profiles!reviews_reviewee_id_fkey(id, full_name, avatar_url)';

const safeNotify = async (payload: {
  user_id: string;
  type: string;
  title: string;
  body?: string;
  data?: Record<string, unknown>;
}): Promise<void> => {
  try {
    const { error } = await supabaseAdmin.from('notifications').insert(payload);
    if (error) console.error('notification insert failed:', error.message);
  } catch (err) {
    console.error('notification insert threw:', err);
  }
};

export const submitReview = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { swap_id, reviewee_id, rating, comment, tags } = req.body;

    if (!swap_id || !reviewee_id || rating === undefined) {
      res.status(400).json({ error: 'swap_id, reviewee_id and rating are required' });
      return;
    }

    const ratingNum = Number(rating);
    if (Number.isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      res.status(400).json({ error: 'rating must be between 1 and 5' });
      return;
    }

    if (reviewee_id === req.user.id) {
      res.status(400).json({ error: 'You cannot review yourself' });
      return;
    }

    const { data: swap, error: swapError } = await supabaseAdmin
      .from('swaps')
      .select('id, seeker_id, provider_id, status')
      .eq('id', swap_id)
      .maybeSingle();

    if (swapError) {
      res.status(400).json({ error: swapError.message });
      return;
    }
    if (!swap) {
      res.status(404).json({ error: 'Swap not found' });
      return;
    }
    if (swap.status !== 'completed') {
      res.status(400).json({ error: 'Reviews can only be submitted for completed swaps' });
      return;
    }
    if (swap.seeker_id !== req.user.id && swap.provider_id !== req.user.id) {
      res.status(403).json({ error: 'You are not a participant in this swap' });
      return;
    }

    const otherParticipant =
      swap.seeker_id === req.user.id ? swap.provider_id : swap.seeker_id;
    if (reviewee_id !== otherParticipant) {
      res.status(400).json({ error: 'reviewee_id must be the other swap participant' });
      return;
    }

    const { data: existing, error: existingError } = await supabaseAdmin
      .from('reviews')
      .select('id')
      .eq('swap_id', swap_id)
      .eq('reviewer_id', req.user.id)
      .maybeSingle();

    if (existingError) {
      res.status(400).json({ error: existingError.message });
      return;
    }
    if (existing) {
      res.status(400).json({ error: 'Already reviewed this swap' });
      return;
    }

    const payload: Record<string, unknown> = {
      swap_id,
      reviewer_id: req.user.id,
      reviewee_id,
      rating: ratingNum,
    };
    if (comment !== undefined) payload.comment = comment;
    if (tags !== undefined) payload.tags = tags;

    const { data: review, error: insertError } = await supabaseAdmin
      .from('reviews')
      .insert(payload)
      .select()
      .single();

    if (insertError) {
      const code = (insertError as { code?: string }).code;
      if (code === '23505') {
        res.status(400).json({ error: 'Already reviewed this swap' });
        return;
      }
      res.status(400).json({ error: insertError.message });
      return;
    }

    await safeNotify({
      user_id: reviewee_id,
      type: 'review_received',
      title: 'New Review',
      body: `You received a ${ratingNum}-star review`,
      data: { review_id: review.id, swap_id },
    });

    res.status(201).json(review);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getReviewsForUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const { limit, offset } = req.query;

    const limitNum = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const offsetNum = Math.max(Number(offset) || 0, 0);

    const { data: reviews, error } = await supabaseAdmin
      .from('reviews')
      .select(`*, ${REVIEWER_JOIN}`)
      .eq('reviewee_id', userId)
      .order('created_at', { ascending: false })
      .range(offsetNum, offsetNum + limitNum - 1);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('rating, review_count')
      .eq('id', userId)
      .maybeSingle();

    res.status(200).json({
      reviews: reviews ?? [],
      total_count: profile?.review_count ?? 0,
      average_rating: profile?.rating ?? 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getReviewsByUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const { limit, offset } = req.query;

    const limitNum = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const offsetNum = Math.max(Number(offset) || 0, 0);

    const { data, error } = await supabaseAdmin
      .from('reviews')
      .select(`*, ${REVIEWEE_JOIN}`)
      .eq('reviewer_id', userId)
      .order('created_at', { ascending: false })
      .range(offsetNum, offsetNum + limitNum - 1);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({ reviews: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getSwapReviews = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { swapId } = req.params;

    const { data: swap, error: swapError } = await supabaseAdmin
      .from('swaps')
      .select('id, seeker_id, provider_id')
      .eq('id', swapId)
      .maybeSingle();

    if (swapError) {
      res.status(400).json({ error: swapError.message });
      return;
    }
    if (!swap) {
      res.status(404).json({ error: 'Swap not found' });
      return;
    }
    if (swap.seeker_id !== req.user.id && swap.provider_id !== req.user.id) {
      res.status(403).json({ error: 'You are not a participant in this swap' });
      return;
    }

    const { data: reviews, error } = await supabaseAdmin
      .from('reviews')
      .select(`*, ${REVIEWER_JOIN}, ${REVIEWEE_JOIN}`)
      .eq('swap_id', swapId)
      .order('created_at', { ascending: false });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({ reviews: reviews ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getMyReviews = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { limit, offset } = req.query;
    const limitNum = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const offsetNum = Math.max(Number(offset) || 0, 0);

    const { data: reviews, error } = await supabaseAdmin
      .from('reviews')
      .select(`*, ${REVIEWER_JOIN}`)
      .eq('reviewee_id', req.user.id)
      .order('created_at', { ascending: false })
      .range(offsetNum, offsetNum + limitNum - 1);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('rating, review_count')
      .eq('id', req.user.id)
      .maybeSingle();

    res.status(200).json({
      reviews: reviews ?? [],
      total_count: profile?.review_count ?? 0,
      average_rating: profile?.rating ?? 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};
