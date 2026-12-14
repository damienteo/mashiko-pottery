-- Idempotent seed script for public.fair_stalls
-- Distributes all active, published fictional sample potters evenly across 5 Mashiko public zones.
-- Coordinates are approximate placements within each zone for map rendering only (never shown in UI).

WITH active_potters AS (
  SELECT
    id AS potter_id,
    ROW_NUMBER() OVER (ORDER BY id ASC) - 1 AS idx
  FROM public."Potter"
  WHERE active = true AND "isDraft" = false
),
zones(zone_idx, zone_key, prefix, zone_name_ja, zone_name_en, zone_name_zh, base_lat, base_lng) AS (
  VALUES
    (0, 'jonaizaka', 'A', '城内坂通り',       'Jonai-zaka Main Street',        '城内坂主街',     36.4653, 140.0982),
    (1, 'kyohan',    'B', '共販センター周辺', 'Kyohan Center Area',            '共贩中心周边',   36.4660, 140.1052),
    (2, 'iseki',     'C', '遺跡広場',         'Iseki Hiroba Tent Plaza',       '遗迹广场',       36.4638, 140.1048),
    (3, 'kenmoku',   'D', '見目陶苑周辺',     'Kenmoku / Ceramic Village Area','见目陶苑周边',   36.4674, 140.1012),
    (4, 'satoyama',  'E', '路地裏・里山エリア','Sato-yama / Side Alley Stalls', '小巷・里山区域', 36.4671, 140.0952)
),
assigned AS (
  SELECT
    ap.potter_id,
    z.zone_key,
    z.prefix,
    z.zone_name_ja,
    z.zone_name_en,
    z.zone_name_zh,
    z.base_lat,
    z.base_lng,
    ROW_NUMBER() OVER (PARTITION BY z.zone_key ORDER BY ap.potter_id ASC) AS slot_num
  FROM active_potters ap
  JOIN zones z ON z.zone_idx = (ap.idx % 5)
),
positioned AS (
  SELECT
    potter_id,
    zone_key,
    zone_name_ja,
    zone_name_en,
    zone_name_zh,
    'DEMO-' || prefix || LPAD(slot_num::text, 2, '0') AS sample_booth_code,
    -- Spread stalls neatly in an organic 2-row / curved cluster within each zone (~40-180m spread)
    ROUND((base_lat + (((slot_num - 1) % 3) - 1) * 0.00042 + ((slot_num - 1) / 3 - 1) * 0.00028)::numeric, 6)::double precision AS lat,
    ROUND((base_lng + (((slot_num - 1) / 3) - 1) * 0.00068 + (((slot_num - 1) % 3) - 1) * 0.00032)::numeric, 6)::double precision AS lng
  FROM assigned
)
INSERT INTO public.fair_stalls (
  potter_id,
  zone_key,
  zone_name_ja,
  zone_name_en,
  zone_name_zh,
  sample_booth_code,
  lat,
  lng,
  fair_season_label,
  is_sample
)
SELECT
  potter_id,
  zone_key,
  zone_name_ja,
  zone_name_en,
  zone_name_zh,
  sample_booth_code,
  lat,
  lng,
  'Spring / Autumn Sample Layout',
  true
FROM positioned
ON CONFLICT (potter_id) DO UPDATE SET
  zone_key = EXCLUDED.zone_key,
  zone_name_ja = EXCLUDED.zone_name_ja,
  zone_name_en = EXCLUDED.zone_name_en,
  zone_name_zh = EXCLUDED.zone_name_zh,
  sample_booth_code = EXCLUDED.sample_booth_code,
  lat = EXCLUDED.lat,
  lng = EXCLUDED.lng,
  fair_season_label = EXCLUDED.fair_season_label,
  is_sample = EXCLUDED.is_sample,
  updated_at = now();
