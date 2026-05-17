export type TaskLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type TaskStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';

export type Category = {
  id: string;
  name: string;
  icon: string;
  color: string;
};

export type TaskSeeker = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  rating: number;
  review_count?: number;
  is_verified: boolean;
};

export type Task = {
  id: string;
  seeker_id: string;
  category_id: string;
  title: string;
  description: string;
  level: TaskLevel;
  credits: number;
  deadline: string | null;
  tags: string[] | null;
  slots_available: number;
  slots_filled: number;
  is_urgent: boolean;
  views: number;
  status: TaskStatus;
  created_at: string;
  seeker?: TaskSeeker;
  category?: Category;
};

export type CreateTaskPayload = {
  title: string;
  description: string;
  category_id: string;
  level: TaskLevel;
  credits: number;
  deadline?: string | null;
  tags?: string[];
  slots_available?: number;
  is_urgent?: boolean;
};
