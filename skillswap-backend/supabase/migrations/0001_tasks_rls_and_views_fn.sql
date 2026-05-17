-- Tasks: RLS + view-counter function
-- Run in Supabase SQL editor.

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tasks are viewable by everyone"
  ON public.tasks FOR SELECT
  USING (true);

CREATE POLICY "Users can insert own tasks"
  ON public.tasks FOR INSERT
  WITH CHECK (auth.uid() = seeker_id);

CREATE POLICY "Users can update own tasks"
  ON public.tasks FOR UPDATE
  USING (auth.uid() = seeker_id);

CREATE POLICY "Users can delete own tasks"
  ON public.tasks FOR DELETE
  USING (auth.uid() = seeker_id);

CREATE OR REPLACE FUNCTION increment_task_views(task_id UUID)
RETURNS VOID AS $$
  UPDATE tasks SET views = views + 1 WHERE id = task_id;
$$ LANGUAGE sql SECURITY DEFINER;
