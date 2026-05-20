import { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';

const SEEKER_SELECT = 'id, full_name, avatar_url, rating, is_verified';
const SEEKER_DETAIL_SELECT = 'id, full_name, avatar_url, rating, review_count, is_verified';
const CATEGORY_SELECT = 'id, name, icon, color';
const PROVIDER_SELECT = 'id, full_name, avatar_url, rating, review_count, is_verified, skills_offered';

export const createTask = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const {
      title,
      description,
      category_id,
      level,
      credits,
      deadline,
      tags,
      slots_available,
      is_urgent,
    } = req.body;

    if (!title || !description || !category_id || !level || credits === undefined) {
      res.status(400).json({
        error: 'title, description, category_id, level and credits are required',
      });
      return;
    }

    const creditsNum = Number(credits);
    if (Number.isNaN(creditsNum) || creditsNum <= 0) {
      res.status(400).json({ error: 'credits must be a positive number' });
      return;
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('credit_balance')
      .eq('id', req.user.id)
      .single();

    if (profileError || !profile) {
      res.status(400).json({ error: profileError?.message ?? 'Profile not found' });
      return;
    }

    if ((profile.credit_balance ?? 0) < creditsNum) {
      res.status(400).json({ error: 'Insufficient credit balance' });
      return;
    }

    const insertPayload: Record<string, unknown> = {
      seeker_id: req.user.id,
      title,
      description,
      category_id,
      level,
      credits: creditsNum,
      status: 'open',
    };
    if (deadline !== undefined) insertPayload.deadline = deadline;
    if (tags !== undefined) insertPayload.tags = tags;
    if (slots_available !== undefined) insertPayload.slots_available = slots_available;
    if (is_urgent !== undefined) insertPayload.is_urgent = is_urgent;

    const { data, error } = await supabaseAdmin
      .from('tasks')
      .insert(insertPayload)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(201).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      category_id,
      level,
      is_urgent,
      status,
      search,
      limit,
      offset,
    } = req.query;

    const limitNum = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const offsetNum = Math.max(Number(offset) || 0, 0);

    let query = supabaseAdmin
      .from('tasks')
      .select(
        `*, seeker:profiles!tasks_seeker_id_fkey(${SEEKER_SELECT}), category:categories(${CATEGORY_SELECT})`
      )
      .eq('status', typeof status === 'string' && status.length > 0 ? status : 'open');

    if (typeof category_id === 'string') query = query.eq('category_id', category_id);
    if (typeof level === 'string') query = query.eq('level', level);
    if (typeof is_urgent === 'string') query = query.eq('is_urgent', is_urgent === 'true');
    if (typeof search === 'string' && search.length > 0) {
      query = query.ilike('title', `%${search}%`);
    }

    query = query.order('created_at', { ascending: false }).range(offsetNum, offsetNum + limitNum - 1);

    const { data, error } = await query;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({
      tasks: data ?? [],
      limit: limitNum,
      offset: offsetNum,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getTaskById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id) {
      res.status(400).json({ error: 'task id is required' });
      return;
    }

    const { error: rpcError } = await supabaseAdmin.rpc('increment_task_views', {
      task_id: id,
    });

    if (rpcError) {
      console.error('increment_task_views failed:', rpcError.message);
    }

    const { data, error } = await supabaseAdmin
      .from('tasks')
      .select(
        `*, seeker:profiles!tasks_seeker_id_fkey(${SEEKER_DETAIL_SELECT}), category:categories(${CATEGORY_SELECT})`
      )
      .eq('id', id)
      .maybeSingle();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    if (!data) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    res.status(200).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getMyTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { status } = req.query;

    let query = supabaseAdmin
      .from('tasks')
      .select(`*, category:categories(${CATEGORY_SELECT})`)
      .eq('seeker_id', req.user.id);

    if (typeof status === 'string' && status.length > 0) {
      query = query.eq('status', status);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({ tasks: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const updateTask = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('tasks')
      .select('seeker_id, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      res.status(400).json({ error: fetchError.message });
      return;
    }

    if (!existing) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    if (existing.seeker_id !== req.user.id) {
      res.status(403).json({ error: 'You are not the owner of this task' });
      return;
    }

    if (existing.status !== 'open') {
      res.status(400).json({ error: 'Only tasks with status "open" can be updated' });
      return;
    }

    const { title, description, deadline, tags, is_urgent } = req.body;

    const updates: Record<string, unknown> = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (deadline !== undefined) updates.deadline = deadline;
    if (tags !== undefined) updates.tags = tags;
    if (is_urgent !== undefined) updates.is_urgent = is_urgent;

    if (Object.keys(updates).length === 0) {
      res.status(400).json({ error: 'No updatable fields provided' });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from('tasks')
      .update(updates)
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

export const deleteTask = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('tasks')
      .select('seeker_id, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      res.status(400).json({ error: fetchError.message });
      return;
    }

    if (!existing) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    if (existing.seeker_id !== req.user.id) {
      res.status(403).json({ error: 'You are not the owner of this task' });
      return;
    }

    if (existing.status === 'in_progress') {
      res.status(400).json({ error: 'Cannot delete a task that is in progress' });
      return;
    }

    const { error } = await supabaseAdmin.from('tasks').delete().eq('id', id);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({ message: 'Task deleted' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

// ---------------------------------------------------------------------------
// My Posted Tasks
// ---------------------------------------------------------------------------

export const getMyPostedTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { status, limit, offset } = req.query;
    const limitNum = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const offsetNum = Math.max(Number(offset) || 0, 0);

    let query = supabaseAdmin
      .from('tasks')
      .select(`*, category:categories(${CATEGORY_SELECT})`, { count: 'exact' })
      .eq('seeker_id', req.user.id);

    if (typeof status === 'string' && status.length > 0) {
      query = query.eq('status', status);
    }

    query = query
      .order('created_at', { ascending: false })
      .range(offsetNum, offsetNum + limitNum - 1);

    const { data: tasks, count, error } = await query;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    if (!tasks || tasks.length === 0) {
      res.status(200).json({ tasks: [], total_count: 0 });
      return;
    }

    // Fetch all swap rows for the returned tasks in one query
    const taskIds = tasks.map((t) => t.id as string);

    const { data: swapRows, error: swapError } = await supabaseAdmin
      .from('swaps')
      .select('task_id, status')
      .in('task_id', taskIds);

    if (swapError) {
      res.status(400).json({ error: swapError.message });
      return;
    }

    // Build per-task count lookup
    const countsMap: Record<
      string,
      { pending_applications: number; accepted_count: number; completed_count: number }
    > = {};

    for (const row of swapRows ?? []) {
      const tid = row.task_id as string;
      if (!countsMap[tid]) {
        countsMap[tid] = { pending_applications: 0, accepted_count: 0, completed_count: 0 };
      }
      if (row.status === 'pending') countsMap[tid].pending_applications += 1;
      else if (row.status === 'accepted') countsMap[tid].accepted_count += 1;
      else if (row.status === 'completed') countsMap[tid].completed_count += 1;
    }

    const enriched = tasks.map((task) => ({
      ...task,
      ...(countsMap[task.id as string] ?? {
        pending_applications: 0,
        accepted_count: 0,
        completed_count: 0,
      }),
    }));

    res.status(200).json({ tasks: enriched, total_count: count ?? 0 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

// ---------------------------------------------------------------------------
// Task Applications
// ---------------------------------------------------------------------------

export const getTaskApplications = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    // Verify the task belongs to the current user
    const { data: task, error: taskError } = await supabaseAdmin
      .from('tasks')
      .select('seeker_id')
      .eq('id', id)
      .maybeSingle();

    if (taskError) {
      res.status(400).json({ error: taskError.message });
      return;
    }
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    if (task.seeker_id !== req.user.id) {
      res.status(403).json({ error: 'You are not the owner of this task' });
      return;
    }

    const { data: applications, error } = await supabaseAdmin
      .from('swaps')
      .select(`*, provider:profiles!swaps_provider_id_fkey(${PROVIDER_SELECT})`)
      .eq('task_id', id)
      .order('created_at', { ascending: false });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({ applications: applications ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

// ---------------------------------------------------------------------------
// Close Task
// ---------------------------------------------------------------------------

export const closeTask = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    // Fetch task for ownership + status checks
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('tasks')
      .select('seeker_id, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      res.status(400).json({ error: fetchError.message });
      return;
    }
    if (!existing) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    if (existing.seeker_id !== req.user.id) {
      res.status(403).json({ error: 'You are not the owner of this task' });
      return;
    }
    if (existing.status !== 'open') {
      res.status(400).json({ error: 'Only open tasks can be closed' });
      return;
    }

    // Cancel all pending swaps for this task first
    const { error: swapError } = await supabaseAdmin
      .from('swaps')
      .update({ status: 'cancelled' })
      .eq('task_id', id)
      .eq('status', 'pending');

    if (swapError) {
      res.status(400).json({ error: swapError.message });
      return;
    }

    // Update task status to cancelled
    const { data: updated, error: updateError } = await supabaseAdmin
      .from('tasks')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      res.status(400).json({ error: updateError.message });
      return;
    }

    res.status(200).json(updated);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};
