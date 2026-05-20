export type User = {
  id: string;
  full_name: string;
  email: string;
  university: string | null;
  major: string | null;
  bio: string | null;
  avatar_url: string | null;
  skills_offered: string[];
  skills_needed: string[];
  credit_balance: number;
  rating: number;
  review_count: number;
  swap_count: number;
  is_premium: boolean;
  is_verified: boolean;
  created_at: string;
};

export type UserStats = {
  swap_count: number;
  rating: number;
  review_count: number;
  total_tasks_posted: number;
  total_tasks_completed: number;
  total_helped: number;
};
