-- CreateTable: fair_stalls (unofficial prototype seasonal pottery fair map placements)
CREATE TABLE IF NOT EXISTS public.fair_stalls (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  potter_id INTEGER NOT NULL,
  zone_key TEXT NOT NULL,
  zone_name_ja TEXT NOT NULL,
  zone_name_en TEXT NOT NULL,
  zone_name_zh TEXT NOT NULL,
  sample_booth_code TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  fair_season_label TEXT NOT NULL DEFAULT 'Spring / Autumn Sample Layout',
  is_sample BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ(6) NOT NULL DEFAULT now(),

  CONSTRAINT fair_stalls_pkey PRIMARY KEY (id),
  CONSTRAINT fair_stalls_potter_id_fkey
    FOREIGN KEY (potter_id) REFERENCES public."Potter"(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fair_stalls_zone_key_check
    CHECK (zone_key IN ('jonaizaka', 'kyohan', 'iseki', 'kenmoku', 'satoyama'))
);

CREATE UNIQUE INDEX IF NOT EXISTS fair_stalls_potter_id_key
  ON public.fair_stalls (potter_id);

CREATE UNIQUE INDEX IF NOT EXISTS fair_stalls_sample_booth_code_key
  ON public.fair_stalls (sample_booth_code);

CREATE INDEX IF NOT EXISTS fair_stalls_zone_key_idx
  ON public.fair_stalls (zone_key);

-- Row-Level Security: public read-only for sample fair map data
ALTER TABLE public.fair_stalls ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view fair stalls" ON public.fair_stalls;
CREATE POLICY "Anyone can view fair stalls"
  ON public.fair_stalls
  FOR SELECT
  TO anon, authenticated
  USING (true);
