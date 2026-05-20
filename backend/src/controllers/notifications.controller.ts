import { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';

export const getNotifications = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { limit, offset, unread_only } = req.query;
    const limitNum = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const offsetNum = Math.max(Number(offset) || 0, 0);
    const unreadOnly = unread_only === 'true' || unread_only === '1';

    let query = supabaseAdmin
      .from('notifications')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .range(offsetNum, offsetNum + limitNum - 1);

    if (unreadOnly) query = query.eq('is_read', false);

    const { data: notifications, error } = await query;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    const { count, error: countError } = await supabaseAdmin
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', req.user.id)
      .eq('is_read', false);

    if (countError) {
      res.status(400).json({ error: countError.message });
      return;
    }

    res.status(200).json({
      notifications: notifications ?? [],
      unread_count: count ?? 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const markAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('notifications')
      .select('id, user_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      res.status(400).json({ error: fetchError.message });
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }
    if (existing.user_id !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const markAllAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', req.user.id)
      .eq('is_read', false)
      .select('id');

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({ updated: data?.length ?? 0 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const deleteNotification = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('notifications')
      .select('id, user_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      res.status(400).json({ error: fetchError.message });
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }
    if (existing.user_id !== req.user.id) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const { error } = await supabaseAdmin
      .from('notifications')
      .delete()
      .eq('id', id);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({ message: 'Deleted' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};
