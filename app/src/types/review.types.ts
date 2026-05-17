export type ReviewParty = {
  id: string;
  full_name: string;
  avatar_url: string | null;
};

export type Review = {
  id: string;
  swap_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  tags: string[] | null;
  created_at: string;
  reviewer?: ReviewParty;
  reviewee?: ReviewParty;
};

export type ReviewSummary = {
  reviews: Review[];
  total_count: number;
  average_rating: number;
};
