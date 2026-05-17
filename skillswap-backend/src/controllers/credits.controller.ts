import { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';

const CREDIT_PACKS = [
  { id: 'starter', name: 'Starter', credits: 100, price_egp: 15, price_per_credit: 0.15, popular: false },
  { id: 'standard', name: 'Standard', credits: 350, price_egp: 40, price_per_credit: 0.11, popular: true },
  { id: 'pro', name: 'Pro', credits: 800, price_egp: 80, price_per_credit: 0.10, popular: false },
  { id: 'mega', name: 'Mega', credits: 2000, price_egp: 170, price_per_credit: 0.085, popular: false },
];

export const getWallet = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('credit_balance, total_credits_earned, total_credits_spent, swap_count')
      .eq('id', req.user.id)
      .single();

    if (profileError || !profile) {
      res.status(404).json({ error: profileError?.message ?? 'Profile not found' });
      return;
    }

    const { data: heldRows, error: heldError } = await supabaseAdmin
      .from('swaps')
      .select('credits_held')
      .eq('seeker_id', req.user.id)
      .eq('status', 'accepted');

    if (heldError) {
      res.status(400).json({ error: heldError.message });
      return;
    }

    const credits_on_hold = (heldRows ?? []).reduce(
      (sum: number, row: { credits_held: number | null }) => sum + (row.credits_held ?? 0),
      0
    );

    res.status(200).json({
      credit_balance: profile.credit_balance ?? 0,
      credits_on_hold,
      total_credits_earned: profile.total_credits_earned ?? 0,
      total_credits_spent: profile.total_credits_spent ?? 0,
      swap_count: profile.swap_count ?? 0,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getTransactionHistory = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { type, limit, offset } = req.query;

    const limitNum = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const offsetNum = Math.max(Number(offset) || 0, 0);

    let query = supabaseAdmin
      .from('transactions')
      .select('*, swap:swaps(id, task_id)')
      .eq('user_id', req.user.id);

    if (typeof type === 'string' && type.length > 0) {
      query = query.eq('type', type);
    }

    query = query
      .order('created_at', { ascending: false })
      .range(offsetNum, offsetNum + limitNum - 1);

    const { data, error } = await query;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(200).json({
      transactions: data ?? [],
      limit: limitNum,
      offset: offsetNum,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getTransactionById = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('transactions')
      .select('*, swap:swaps(id, task_id)')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    if (!data) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }

    res.status(200).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};

export const getCreditPacks = async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({ packs: CREDIT_PACKS });
};

export const awardMonthlyCredits = async (_req: Request, res: Response): Promise<void> => {
  try {
    const { data: profiles, error: fetchError } = await supabaseAdmin
      .from('profiles')
      .select('id, is_premium, credit_balance, total_credits_earned');

    if (fetchError) {
      res.status(400).json({ error: fetchError.message });
      return;
    }

    if (!profiles || profiles.length === 0) {
      res.status(200).json({ awarded: 0 });
      return;
    }

    let awarded = 0;

    for (const profile of profiles) {
      const amount = profile.is_premium ? 1000 : 100;

      const { error: updateError } = await supabaseAdmin
        .from('profiles')
        .update({
          credit_balance: (profile.credit_balance ?? 0) + amount,
          total_credits_earned: (profile.total_credits_earned ?? 0) + amount,
        })
        .eq('id', profile.id);

      if (updateError) {
        console.error(`profile update failed for ${profile.id}:`, updateError.message);
        continue;
      }

      const { error: txError } = await supabaseAdmin.from('transactions').insert({
        user_id: profile.id,
        type: 'topup',
        amount,
        description: 'Monthly credit allocation',
      });

      if (txError) {
        console.error(`transaction insert failed for ${profile.id}:`, txError.message);
      }

      awarded += 1;
    }

    res.status(200).json({ awarded });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    res.status(500).json({ error: message });
  }
};
