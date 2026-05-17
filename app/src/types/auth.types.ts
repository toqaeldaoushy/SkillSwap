export type Profile = {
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
  total_credits_earned: number;
  total_credits_spent: number;
  swap_count: number;
  review_count: number;
  rating: number;
  is_premium: boolean;
  is_verified: boolean;
  last_seen: string | null;
  created_at: string;
};

export type AuthUser = {
  id: string;
  email: string;
};

export type LoginResponse = {
  access_token: string;
  refresh_token: string;
  user: AuthUser;
};

export type RegisterResponse = {
  id: string;
  email: string;
};
