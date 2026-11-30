-- ============================================================================
-- Migrasi Tambahan: Pindahkan Data Master Statis ke Database Supabase
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Tabel Kategori Fasilitas & Tipe Aset
CREATE TABLE IF NOT EXISTS public.facility_categories (
  id SERIAL PRIMARY KEY,
  label TEXT NOT NULL UNIQUE,
  icon_key TEXT NOT NULL DEFAULT 'Wrench',
  description TEXT NOT NULL DEFAULT '',
  asset_prefix TEXT NOT NULL DEFAULT 'FSL',
  is_report_category BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Daftar Ruangan / Lab Kampus
CREATE TABLE IF NOT EXISTS public.rooms (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Identitas / Konfigurasi Situs
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  app_name TEXT NOT NULL DEFAULT 'SiLapor',
  tagline TEXT NOT NULL DEFAULT 'Sistem Pelaporan Fasilitas Kampus',
  short_subtitle TEXT NOT NULL DEFAULT 'Pelaporan Fasilitas Kampus',
  copyright TEXT NOT NULL DEFAULT '© 2026 PodcastRumahSultan',
  hero_image TEXT NOT NULL DEFAULT '/hero-gelora.jpg',
  hero_image_alt TEXT NOT NULL DEFAULT 'Lingkungan Fasilitas Kampus',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE public.facility_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "facility_categories_all_access" ON public.facility_categories;
CREATE POLICY "facility_categories_all_access" ON public.facility_categories
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "rooms_all_access" ON public.rooms;
CREATE POLICY "rooms_all_access" ON public.rooms
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "site_settings_all_access" ON public.site_settings;
CREATE POLICY "site_settings_all_access" ON public.site_settings
  FOR ALL USING (true) WITH CHECK (true);

-- Seed Data Master Awal
INSERT INTO public.facility_categories (label, icon_key, description, asset_prefix, is_report_category, sort_order)
VALUES
  ('Proyektor & Layar', 'Video', 'Proyektor mati, buram, kabel HDMI/VGA bermasalah, atau layar macet.', 'PRJ', TRUE, 1),
  ('Pendingin Ruangan (AC)', 'Wind', 'AC tidak dingin, bocor air, mati total, atau suara unit berisik.', 'AC', TRUE, 2),
  ('PC / Jaringan', 'Monitor', 'Komputer lab bermasalah, port LAN mati, atau akses Wi-Fi terputus.', 'SWT', TRUE, 3),
  ('Kelistrikan & Stop Kontak', 'Zap', 'Stop kontak rusak, lampu ruang padam, atau kabel berpotensi korslet.', 'ELK', TRUE, 4),
  ('Furnitur (Meja/Kursi)', 'Armchair', 'Kursi kuliah patah, meja goyang, engsel lepas, atau loker rusak.', 'KRS', TRUE, 5),
  ('Sarana Papan Tulis', 'PenTool', 'Papan tulis rusak, retak, dudukan lepas, atau perlengkapan kelas.', 'WBD', TRUE, 6),
  ('Lainnya', 'Wrench', 'Fasilitas pendukung kampus lainnya.', 'FSL', FALSE, 7)
ON CONFLICT (label) DO NOTHING;

INSERT INTO public.rooms (name, sort_order)
VALUES
  ('Lab Komputer 1 (Gedung A Lt. 2)', 1),
  ('Lab Sistem Informasi 1 (Gedung SI Lt. 1)', 2),
  ('Lab Jaringan & Hardware (Gedung B Lt. 3)', 3),
  ('Ruang Kelas C301', 4),
  ('Ruang Kelas C302', 5),
  ('Ruang Seminar Sarjana', 6)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.site_settings (id, app_name, tagline, short_subtitle, copyright, hero_image, hero_image_alt)
VALUES (
  1,
  'SiLapor',
  'Sistem Pelaporan Fasilitas Kampus',
  'Pelaporan Fasilitas Kampus',
  '© 2026 PodcastRumahSultan',
  '/hero-gelora.jpg',
  'Lingkungan Fasilitas Kampus'
)
ON CONFLICT (id) DO NOTHING;
