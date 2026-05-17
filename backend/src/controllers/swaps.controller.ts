import { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';

const SEEKER_JOIN = 'seeker:profiles!swaps_seeker_id_fkey(id, full_name, avatar_url, rating)';
const PROVIDER_JOIN = 'provider:profiles!swaps_provider_id_fkey(id, full_name, avatar_url, rating)';
const TASK_JOIN = 'task:tasks(id, title, credits)';
const DELIVERABLES_JOIN = 'deliverables(*)';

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

export const applyToTask = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { task_id } = req.body;
    if (!task_id) {
      res.status(400).json({ error: 'task_id is required' });
      return;
    }

    const { data: task, error: taskError } = await supabaseAdmin
      .from('tasks')
      .select('id, seeker_id, status, credits, slots_filled, slots_available')
      .eq('id', task_id)
      .maybeSingle();

    if (taskError) {
      res.status(400).json({ error: taskError.message });
      return;
    }
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    if (task.status !== 'open') {
      res.status(400).json({ error: 'Task is not open for applications' });
      return;
    }
    if (task.seeker_id === req.user.id) {
      res.status(400).json({ error: 'You cannot apply to your own task' });
      return;
    }
    if ((task.slots_filled ?? 0) >= (task.slots_available ?? 0)) {
      res.status(400).json({ error: 'No slots available' });
      return;
    }

    const { data: existing, error: existingError } = await supabaseAdmin
      .from('swaps')
      .select('id, status')
      .eq('task_id', task_id)
      .eq('provider_id', req.user.id)
      .in('status', ['pending', 'accepted'])
      .maybeSingle();

    if (existingError) {
      res.status(400).json({ error: existingError.message });
      return;
    }
    if (existing) {
      res.status(400).json({ error: 'You already have an active swap on this task' });
      return;
    }

    const { data: provider } = await supabaseAdmin
      .from('profiles')
      .select('full_name')
      .eq('id', req.user.id)
      .maybeSingle();

    const { data: swap, error: insertError } = await supabaseAdmin
      .from('swaps')
      .insert({
        task_id,
        seeker_id: task.seeker_id,
        provider_id: req.user.id,
        credits_held: task.credits,
        status: 'pending',
      })
      .select()
      .single();

    if (insertError || !swap) {
      res.status(400).json({ error: insertError?.message ?? 'Failed to create swap' });
      return;
    }

    await safeNotify({
      user_id: task.seeker_id,
      type: 'swap_request',
      title: 'New Swap Request',
      body: `${provider?.full_name ?? 'Someone'} wants to help with your task`,
      data: { swap_id: swap.id, task_id },
    });

    res.status(201).json(swap);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const acceptSwap = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const { data: swap, error: swapError } = await supabaseAdmin
      .from('swaps')
      .select('id, task_id, seeker_id, provider_id, status, credits_held')
      .eq('id', id)
      .maybeSingle();

    if (swapError) {
      res.status(400).json({ error: swapError.message });
      return;
    }
    if (!swap) {
      res.status(404).json({ error: 'Swap not found' });
      return;
    }
    if (swap.seeker_id !== req.user.id) {
      res.status(403).json({ error: 'Only the seeker can accept this swap' });
      return;
    }
    if (swap.status !== 'pending') {
      res.status(400).json({ error: 'Only pending swaps can be accepted' });
      return;
    }

    const { data: seekerProfile, error: seekerError } = await supabaseAdmin
      .from('profiles')
      .select('credit_balance, total_credits_spent')
      .eq('id', swap.seeker_id)
      .single();

    if (seekerError || !seekerProfile) {
      res.status(400).json({ error: seekerError?.message ?? 'Seeker profile not found' });
      return;
    }
    if ((seekerProfile.credit_balance ?? 0) < swap.credits_held) {
      res.status(400).json({ error: 'Insufficient credit balance' });
      return;
    }

    const { data: updatedSwap, error: updateError } = await supabaseAdmin
      .from('swaps')
      .update({ status: 'accepted' })
      .eq('id', id)
      .select()
      .single();

    if (updateError || !updatedSwap) {
      res.status(400).json({ error: updateError?.message ?? 'Failed to update swap' });
      return;
    }

    const newBalance = (seekerProfile.credit_balance ?? 0) - swap.credits_held;
    const newSpent = (seekerProfile.total_credits_spent ?? 0) + swap.credits_held;
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ credit_balance: newBalance, total_credits_spent: newSpent })
      .eq('id', swap.seeker_id);

    if (profileError) {
      res.status(400).json({ error: profileError.message });
      return;
    }

    const { error: txError } = await supabaseAdmin.from('transactions').insert({
      user_id: swap.seeker_id,
      type: 'held',
      amount: swap.credits_held,
      description: 'Credits held for swap',
      swap_id: swap.id,
    });

    if (txError) console.error('held transaction insert failed:', txError.message);

    const { data: task, error: taskError } = await supabaseAdmin
      .from('tasks')
      .select('slots_filled, slots_available, status')
      .eq('id', swap.task_id)
      .single();

    if (!taskError && task) {
      const newFilled = (task.slots_filled ?? 0) + 1;
      const taskUpdates: Record<string, unknown> = { slots_filled: newFilled };
      if (newFilled >= (task.slots_available ?? 0)) {
        taskUpdates.status = 'in_progress';
      }
      const { error: tUpdateError } = await supabaseAdmin
        .from('tasks')
        .update(taskUpdates)
        .eq('id', swap.task_id);
      if (tUpdateError) console.error('task update failed:', tUpdateError.message);
    }

    await safeNotify({
      user_id: swap.provider_id,
      type: 'swap_accepted',
      title: 'Swap Accepted',
      body: 'Your swap request was accepted. You can now submit a deliverable.',
      data: { swap_id: swap.id, task_id: swap.task_id },
    });

    res.status(200).json(updatedSwap);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const submitDeliverable = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;
    const { file_url, link, notes } = req.body;

    if (!file_url && !link && !notes) {
      res.status(400).json({ error: 'At least one of file_url, link or notes is required' });
      return;
    }

    const { data: swap, error: swapError } = await supabaseAdmin
      .from('swaps')
      .select('id, seeker_id, provider_id, status')
      .eq('id', id)
      .maybeSingle();

    if (swapError) {
      res.status(400).json({ error: swapError.message });
      return;
    }
    if (!swap) {
      res.status(404).json({ error: 'Swap not found' });
      return;
    }
    if (swap.provider_id !== req.user.id) {
      res.status(403).json({ error: 'Only the provider can submit a deliverable' });
      return;
    }
    if (swap.status !== 'accepted') {
      res.status(400).json({ error: 'Deliverables can only be submitted on accepted swaps' });
      return;
    }

    const payload: Record<string, unknown> = {
      swap_id: swap.id,
      provider_id: req.user.id,
    };
    if (file_url !== undefined) payload.file_url = file_url;
    if (link !== undefined) payload.link = link;
    if (notes !== undefined) payload.notes = notes;

    const { data: deliverable, error: insertError } = await supabaseAdmin
      .from('deliverables')
      .insert(payload)
      .select()
      .single();

    if (insertError || !deliverable) {
      res.status(400).json({ error: insertError?.message ?? 'Failed to insert deliverable' });
      return;
    }

    await safeNotify({
      user_id: swap.seeker_id,
      type: 'swap_completed',
      title: 'Deliverable Submitted',
      body: 'Review and confirm to release credits',
      data: { swap_id: swap.id, deliverable_id: deliverable.id },
    });

    res.status(201).json(deliverable);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const confirmCompletion = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const { data: swap, error: swapError } = await supabaseAdmin
      .from('swaps')
      .select('id, task_id, seeker_id, provider_id, status, credits_held')
      .eq('id', id)
      .maybeSingle();

    if (swapError) {
      res.status(400).json({ error: swapError.message });
      return;
    }
    if (!swap) {
      res.status(404).json({ error: 'Swap not found' });
      return;
    }
    if (swap.seeker_id !== req.user.id) {
      res.status(403).json({ error: 'Only the seeker can confirm completion' });
      return;
    }
    if (swap.status !== 'accepted') {
      res.status(400).json({ error: 'Only accepted swaps can be completed' });
      return;
    }

    const { data: updatedSwap, error: updateError } = await supabaseAdmin
      .from('swaps')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (updateError || !updatedSwap) {
      res.status(400).json({ error: updateError?.message ?? 'Failed to update swap' });
      return;
    }

    const { data: providerProfile, error: providerError } = await supabaseAdmin
      .from('profiles')
      .select('credit_balance, total_credits_earned, swap_count')
      .eq('id', swap.provider_id)
      .single();

    if (providerError || !providerProfile) {
      res.status(400).json({ error: providerError?.message ?? 'Provider profile not found' });
      return;
    }

    const { error: providerUpdateError } = await supabaseAdmin
      .from('profiles')
      .update({
        credit_balance: (providerProfile.credit_balance ?? 0) + swap.credits_held,
        total_credits_earned: (providerProfile.total_credits_earned ?? 0) + swap.credits_held,
        swap_count: (providerProfile.swap_count ?? 0) + 1,
      })
      .eq('id', swap.provider_id);

    if (providerUpdateError) {
      res.status(400).json({ error: providerUpdateError.message });
      return;
    }

    const { data: seekerProfile, error: seekerFetchError } = await supabaseAdmin
      .from('profiles')
      .select('swap_count')
      .eq('id', swap.seeker_id)
      .single();

    if (!seekerFetchError && seekerProfile) {
      const { error: seekerUpdateError } = await supabaseAdmin
        .from('profiles')
        .update({ swap_count: (seekerProfile.swap_count ?? 0) + 1 })
        .eq('id', swap.seeker_id);
      if (seekerUpdateError) console.error('seeker swap_count update failed:', seekerUpdateError.message);
    }

    const { error: earnedTxError } = await supabaseAdmin.from('transactions').insert({
      user_id: swap.provider_id,
      type: 'earned',
      amount: swap.credits_held,
      description: 'Credits earned from completed swap',
      swap_id: swap.id,
    });
    if (earnedTxError) console.error('earned transaction insert failed:', earnedTxError.message);

    const { error: spentTxError } = await supabaseAdmin.from('transactions').insert({
      user_id: swap.seeker_id,
      type: 'spent',
      amount: swap.credits_held,
      description: 'Credits spent on completed swap',
      swap_id: swap.id,
    });
    if (spentTxError) console.error('spent transaction insert failed:', spentTxError.message);

    await safeNotify({
      user_id: swap.provider_id,
      type: 'credits_received',
      title: 'Credits Received',
      body: `You received ${swap.credits_held} credits`,
      data: { swap_id: swap.id, amount: swap.credits_held },
    });

    res.status(200).json(updatedSwap);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const cancelSwap = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;
    const { reason } = req.body ?? {};

    const { data: swap, error: swapError } = await supabaseAdmin
      .from('swaps')
      .select('id, task_id, seeker_id, provider_id, status, credits_held')
      .eq('id', id)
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
      res.status(403).json({ error: 'Only the seeker or provider can cancel this swap' });
      return;
    }
    if (swap.status !== 'pending' && swap.status !== 'accepted') {
      res.status(400).json({ error: 'Only pending or accepted swaps can be cancelled' });
      return;
    }

    const previousStatus = swap.status;

    const { data: updatedSwap, error: updateError } = await supabaseAdmin
      .from('swaps')
      .update({ status: 'cancelled', cancelled_reason: reason ?? null })
      .eq('id', id)
      .select()
      .single();

    if (updateError || !updatedSwap) {
      res.status(400).json({ error: updateError?.message ?? 'Failed to update swap' });
      return;
    }

    if (previousStatus === 'accepted') {
      const { data: seekerProfile, error: seekerError } = await supabaseAdmin
        .from('profiles')
        .select('credit_balance')
        .eq('id', swap.seeker_id)
        .single();

      if (!seekerError && seekerProfile) {
        const { error: refundError } = await supabaseAdmin
          .from('profiles')
          .update({ credit_balance: (seekerProfile.credit_balance ?? 0) + swap.credits_held })
          .eq('id', swap.seeker_id);
        if (refundError) console.error('refund failed:', refundError.message);
      }

      const { error: txError } = await supabaseAdmin.from('transactions').insert({
        user_id: swap.seeker_id,
        type: 'released',
        amount: swap.credits_held,
        description: 'Credits released from cancelled swap',
        swap_id: swap.id,
      });
      if (txError) console.error('released transaction insert failed:', txError.message);

      const { data: task, error: taskError } = await supabaseAdmin
        .from('tasks')
        .select('slots_filled, status')
        .eq('id', swap.task_id)
        .single();

      if (!taskError && task) {
        const newFilled = Math.max(0, (task.slots_filled ?? 0) - 1);
        const taskUpdates: Record<string, unknown> = { slots_filled: newFilled };
        if (task.status === 'in_progress') {
          taskUpdates.status = 'open';
        }
        const { error: tUpdateError } = await supabaseAdmin
          .from('tasks')
          .update(taskUpdates)
          .eq('id', swap.task_id);
        if (tUpdateError) console.error('task update failed:', tUpdateError.message);
      }
    }

    res.status(200).json(updatedSwap);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getMySwaps = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { role, status } = req.query;

    let query = supabaseAdmin
      .from('swaps')
      .select(`*, ${TASK_JOIN}, ${SEEKER_JOIN}, ${PROVIDER_JOIN}`);

    if (role === 'seeker') {
      query = query.eq('seeker_id', req.user.id);
    } else if (role === 'provider') {
      query = query.eq('provider_id', req.user.id);
    } else {
      query = query.or(`seeker_id.eq.${req.user.id},provider_id.eq.${req.user.id}`);
    }

    if (typeof status === 'string' && status.length > 0) {
      query = query.eq('status', status);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({ swaps: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getSwapById = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const { data: swap, error } = await supabaseAdmin
      .from('swaps')
      .select(`*, ${TASK_JOIN}, ${SEEKER_JOIN}, ${PROVIDER_JOIN}, ${DELIVERABLES_JOIN}`)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      res.status(400).json({ error: error.message });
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

    res.status(200).json(swap);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};
