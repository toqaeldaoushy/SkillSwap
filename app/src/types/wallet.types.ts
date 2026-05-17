export type Wallet = {
  credit_balance: number;
  credits_on_hold: number;
  total_credits_earned: number;
  total_credits_spent: number;
  swap_count: number;
};

export type TransactionType = 'earned' | 'spent' | 'held' | 'released' | 'topup';

export type Transaction = {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  description: string | null;
  swap_id: string | null;
  created_at: string;
  swap?: { id: string; task_id: string } | null;
};

export type CreditPack = {
  id: string;
  name: string;
  credits: number;
  price_egp: number;
  price_per_credit: number;
  popular: boolean;
};

export type PaymentMethod = 'paymob' | 'fawry';
