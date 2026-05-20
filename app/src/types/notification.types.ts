export type NotificationType =
  | 'swap_request'
  | 'swap_accepted'
  | 'swap_completed'
  | 'credits_received'
  | 'review_received'
  | 'system';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  is_read: boolean;
  data: any;
  created_at: string;
}
