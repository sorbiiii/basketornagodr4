CREATE TABLE public.fip_snapshot (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.fip_snapshot TO anon, authenticated;
GRANT ALL ON public.fip_snapshot TO service_role;
ALTER TABLE public.fip_snapshot ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read the FIP snapshot" ON public.fip_snapshot FOR SELECT TO anon, authenticated USING (true);