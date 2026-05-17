export type SwapStatus = 'pending' | 'accepted' | 'completed' | 'cancelled';

export type SwapParticipant = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  rating: number;
  is_verified: boolean;
};

export type Deliverable = {
  id: string;
  swap_id: string;
  provider_id: string;
  file_url: string | null;
  link: string | null;
  notes: string | null;
  created_at: string;
};

export type SwapTask = {
  id: string;
  title: string;
  credits: number;
};

export type Swap = {
  id: string;
  task_id: string;
  seeker_id: string;
  provider_id: string;
  credits_held: number;
  status: SwapStatus;
  completed_at: string | null;
  cancelled_reason: string | null;
  created_at: string;
  task?: SwapTask;
  seeker?: SwapParticipant;
  provider?: SwapParticipant;
  deliverables?: Deliverable[];
};

export type Message = {
  id: string;
  swap_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  sender?: {
    id: string;
    full_name: string;
    avatar_url: string | null;
  };
};

export type SwapRole = 'seeker' | 'provider';
