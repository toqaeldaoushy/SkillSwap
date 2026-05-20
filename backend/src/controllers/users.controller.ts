import { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';

const CATEGORY_SELECT = 'id, name, icon, color';
const REVIEWER_JOIN = 'reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url)';

export const searchUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { q, skill, min_rating, limit, offset } = req.query;
    const limitNum = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const offsetNum = Math.max(Number(offset) || 0, 0);

    let query = supabaseAdmin
      .from('profiles')
      .select('*', { count: 'exact' })
      .neq('id', req.user.id);

    if (typeof q === 'string' && q.trim()) {
      query = query.ilike('full_name', `%${q.trim()}%`);
    }
    if (typeof skill === 'string' && skill.trim()) {
      query = query.contains('skills_offered', [skill.trim()]);
    }
    if (min_rating !== undefined) {
      const ratingNum = Number(min_rating);
      if (!Number.isNaN(ratingNum)) {
        query = query.gte('rating', ratingNum);
      }
    }

    query = query
      .order('rating', { ascending: false })
      .order('swap_count', { ascending: false })
      .range(offsetNum, offsetNum + limitNum - 1);

    const { data, count, error } = await query;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({ users: data ?? [], total_count: count ?? 0 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getUserById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    if (!data) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.status(200).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getUserTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { limit, offset } = req.query;
    const limitNum = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const offsetNum = Math.max(Number(offset) || 0, 0);

    const { data, count, error } = await supabaseAdmin
      .from('tasks')
      .select(`*, category:categories(${CATEGORY_SELECT})`, { count: 'exact' })
      .eq('seeker_id', id)
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .range(offsetNum, offsetNum + limitNum - 1);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({ tasks: data ?? [], total_count: count ?? 0 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getUserReviews = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { limit, offset } = req.query;
    const limitNum = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const offsetNum = Math.max(Number(offset) || 0, 0);

    const { data: reviews, count, error } = await supabaseAdmin
      .from('reviews')
      .select(`*, ${REVIEWER_JOIN}`, { count: 'exact' })
      .eq('reviewee_id', id)
      .order('created_at', { ascending: false })
      .range(offsetNum, offsetNum + limitNum - 1);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('rating')
      .eq('id', id)
      .maybeSingle();

    res.status(200).json({
      reviews: reviews ?? [],
      total_count: count ?? 0,
      average_rating: profile?.rating ?? 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getUserStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('swap_count, rating, review_count')
      .eq('id', id)
      .maybeSingle();

    if (profileError) {
      res.status(400).json({ error: profileError.message });
      return;
    }
    if (!profile) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const [postedRes, completedRes, helpedRes] = await Promise.all([
      supabaseAdmin
        .from('tasks')
        .select('id', { count: 'exact', head: true })
        .eq('seeker_id', id),
      supabaseAdmin
        .from('swaps')
        .select('id', { count: 'exact', head: true })
        .eq('seeker_id', id)
        .eq('status', 'completed'),
      supabaseAdmin
        .from('swaps')
        .select('id', { count: 'exact', head: true })
        .eq('provider_id', id)
        .eq('status', 'completed'),
    ]);

    if (postedRes.error) {
      res.status(400).json({ error: postedRes.error.message });
      return;
    }
    if (completedRes.error) {
      res.status(400).json({ error: completedRes.error.message });
      return;
    }
    if (helpedRes.error) {
      res.status(400).json({ error: helpedRes.error.message });
      return;
    }

    res.status(200).json({
      swap_count: profile.swap_count ?? 0,
      rating: profile.rating ?? 0,
      review_count: profile.review_count ?? 0,
      total_tasks_posted: postedRes.count ?? 0,
      total_tasks_completed: completedRes.count ?? 0,
      total_helped: helpedRes.count ?? 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};
