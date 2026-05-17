-- Messages table for swap chat + RLS policies
-- Run in Supabase SQL editor. Also enable Realtime on the messages table
-- under Database > Replication after running this.

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  swap_id UUID NOT NULL REFERENCES public.swaps(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS messages_swap_id_created_at_idx
  ON public.messages (swap_id, created_at);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Swap participants can view messages"
  ON public.messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.swaps
      WHERE swaps.id = messages.swap_id
        AND (swaps.seeker_id = auth.uid() OR swaps.provider_id = auth.uid())
    )
  );

CREATE POLICY "Swap participants can send messages"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM public.swaps
      WHERE swaps.id = messages.swap_id
        AND (swaps.seeker_id = auth.uid() OR swaps.provider_id = auth.uid())
    )
  );
