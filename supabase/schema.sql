-- ============================================================================
-- SiLapor Kampus — Skema Database PostgreSQL + Storage Supabase
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Tabel Akun Login (password disimpan terenkripsi bcrypt via pgcrypto)
CREATE TABLE IF NOT EXISTS public.accounts (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('mahasiswa', 'admin')),
  label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Profil Mahasiswa & Admin Sarpras
CREATE TABLE IF NOT EXISTS public.profiles (
  account_id TEXT PRIMARY KEY REFERENCES public.accounts(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('mahasiswa', 'admin')),
  nama TEXT NOT NULL,
  nim_nip TEXT NOT NULL DEFAULT '',
  jabatan TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Laporan Kerusakan Fasilitas
CREATE TABLE IF NOT EXISTS public.reports (
  id TEXT PRIMARY KEY,
  lokasi TEXT NOT NULL,
  kategori TEXT NOT NULL,
  judul TEXT NOT NULL,
  deskripsi TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Menunggu'
    CHECK (status IN ('Menunggu', 'Diproses', 'Selesai', 'Ditolak')),
  urgensi TEXT NOT NULL DEFAULT 'Sedang'
    CHECK (urgensi IN ('Rendah', 'Sedang', 'Tinggi')),
  tanggal TEXT NOT NULL,
  pelapor TEXT NOT NULL,
  nim_pelapor TEXT NOT NULL,
  teknisi TEXT NOT NULL DEFAULT 'Menunggu verifikasi admin',
  foto_url TEXT NOT NULL DEFAULT '',
  foto_nama TEXT NOT NULL DEFAULT 'lampiran-foto.jpg',
  alasan_penolakan TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Inventaris Aset Kampus
CREATE TABLE IF NOT EXISTS public.assets (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  room TEXT NOT NULL,
  condition TEXT NOT NULL DEFAULT 'Baik'
    CHECK (condition IN ('Baik', 'Perbaikan', 'Rusak')),
  report TEXT NOT NULL DEFAULT 'Tidak ada keluhan',
  inspected TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tabel Permintaan Reset Password
CREATE TABLE IF NOT EXISTS public.reset_requests (
  id TEXT PRIMARY KEY REFERENCES public.accounts(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('mahasiswa', 'admin')),
  label TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  requested_at TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Tabel Pengaturan Sistem & SLA
CREATE TABLE IF NOT EXISTS public.system_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  verif_limit TEXT NOT NULL DEFAULT '6',
  minor_limit TEXT NOT NULL DEFAULT '24h',
  major_limit TEXT NOT NULL DEFAULT '3-7',
  auto_escalate BOOLEAN NOT NULL DEFAULT TRUE,
  email_notify BOOLEAN NOT NULL DEFAULT TRUE,
  require_reject_reason BOOLEAN NOT NULL DEFAULT TRUE,
  holiday_mode BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Row Level Security (RLS)
-- Catatan: Tabel `accounts` tidak diberi policy SELECT langsung agar `password_hash`
-- tidak pernah terekspos ke browser; autentikasi & ubah password berjalan lewat RPC.
-- ============================================================================

ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reset_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_all_access" ON public.profiles;
CREATE POLICY "profiles_all_access" ON public.profiles
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "reports_all_access" ON public.reports;
CREATE POLICY "reports_all_access" ON public.reports
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "assets_all_access" ON public.assets;
CREATE POLICY "assets_all_access" ON public.assets
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "reset_requests_all_access" ON public.reset_requests;
CREATE POLICY "reset_requests_all_access" ON public.reset_requests
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "system_settings_all_access" ON public.system_settings;
CREATE POLICY "system_settings_all_access" ON public.system_settings
  FOR ALL USING (true) WITH CHECK (true);

-- ============================================================================
-- RPC Functions untuk Autentikasi & Manajemen Akun Aman
-- ============================================================================

CREATE OR REPLACE FUNCTION public.silapor_list_accounts()
RETURNS TABLE (
  id TEXT,
  username TEXT,
  role TEXT,
  label TEXT
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT a.id, a.username, a.role, a.label
  FROM public.accounts a
  ORDER BY a.id;
$$;

CREATE OR REPLACE FUNCTION public.silapor_authenticate(
  p_identifier TEXT,
  p_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_id TEXT := LOWER(TRIM(COALESCE(p_identifier, '')));
  v_pass TEXT := TRIM(COALESCE(p_password, ''));
  v_acc RECORD;
BEGIN
  SELECT a.id, a.username, a.role, a.label, a.password_hash
  INTO v_acc
  FROM public.accounts a
  LEFT JOIN public.profiles p ON p.account_id = a.id
  WHERE LOWER(a.username) = v_id
     OR LOWER(COALESCE(p.email, '')) = v_id
  LIMIT 1;

  IF v_acc IS NULL OR v_acc.password_hash <> crypt(v_pass, v_acc.password_hash) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'message', 'Username atau password tidak valid. Silakan coba kembali.'
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'accountId', v_acc.id,
    'username', v_acc.username,
    'role', v_acc.role,
    'label', v_acc.label
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.silapor_change_password(
  p_role TEXT,
  p_current_password TEXT,
  p_new_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_acc RECORD;
  v_new TEXT := TRIM(COALESCE(p_new_password, ''));
  v_curr TEXT := TRIM(COALESCE(p_current_password, ''));
BEGIN
  SELECT id, password_hash INTO v_acc
  FROM public.accounts
  WHERE role = p_role
  LIMIT 1;

  IF v_acc IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Akun tidak ditemukan.');
  END IF;

  IF v_acc.password_hash <> crypt(v_curr, v_acc.password_hash) THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Password saat ini tidak sesuai.');
  END IF;

  IF CHAR_LENGTH(v_new) < 6 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Password baru minimal terdiri dari 6 karakter.');
  END IF;

  UPDATE public.accounts
  SET password_hash = crypt(v_new, gen_salt('bf')),
      updated_at = NOW()
  WHERE id = v_acc.id;

  RETURN jsonb_build_object('ok', true, 'message', 'Password berhasil diperbarui.');
END;
$$;

CREATE OR REPLACE FUNCTION public.silapor_admin_update_account(
  p_account_id TEXT,
  p_username TEXT DEFAULT NULL,
  p_new_password TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user TEXT := NULLIF(TRIM(COALESCE(p_username, '')), '');
  v_pass TEXT := NULLIF(TRIM(COALESCE(p_new_password, '')), '');
  v_dup BOOLEAN;
BEGIN
  IF p_username IS NOT NULL THEN
    IF v_user IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'message', 'Username tidak boleh kosong.');
    END IF;
    IF v_user ~ '\s' THEN
      RETURN jsonb_build_object('ok', false, 'message', 'Username tidak boleh mengandung spasi.');
    END IF;

    SELECT EXISTS (
      SELECT 1 FROM public.accounts
      WHERE id <> p_account_id AND LOWER(username) = LOWER(v_user)
    ) INTO v_dup;

    IF v_dup THEN
      RETURN jsonb_build_object('ok', false, 'message', 'Username sudah digunakan oleh akun lain.');
    END IF;
  END IF;

  IF v_pass IS NOT NULL AND CHAR_LENGTH(v_pass) < 6 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Password baru minimal terdiri dari 6 karakter.');
  END IF;

  UPDATE public.accounts
  SET username = COALESCE(v_user, username),
      password_hash = CASE WHEN v_pass IS NOT NULL THEN crypt(v_pass, gen_salt('bf')) ELSE password_hash END,
      updated_at = NOW()
  WHERE id = p_account_id;

  IF v_pass IS NOT NULL THEN
    DELETE FROM public.reset_requests WHERE id = p_account_id;
  END IF;

  RETURN jsonb_build_object('ok', true, 'message', 'Kredensial akun berhasil diperbarui.');
END;
$$;

CREATE OR REPLACE FUNCTION public.silapor_request_reset(
  p_identifier TEXT,
  p_note TEXT DEFAULT '',
  p_requested_at TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_id TEXT := LOWER(TRIM(COALESCE(p_identifier, '')));
  v_acc RECORD;
  v_ts TEXT := COALESCE(NULLIF(TRIM(p_requested_at), ''), TO_CHAR(NOW(), 'DD Mon YYYY, HH24:MI'));
BEGIN
  IF v_id = '' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Masukkan username atau email akun terlebih dahulu.');
  END IF;

  SELECT a.id, a.username, a.role, a.label
  INTO v_acc
  FROM public.accounts a
  LEFT JOIN public.profiles p ON p.account_id = a.id
  WHERE LOWER(a.username) = v_id
     OR LOWER(COALESCE(p.email, '')) = v_id
  LIMIT 1;

  IF v_acc IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Akun tidak ditemukan pada sistem.');
  END IF;

  INSERT INTO public.reset_requests (id, username, role, label, note, requested_at)
  VALUES (v_acc.id, v_acc.username, v_acc.role, v_acc.label, TRIM(COALESCE(p_note, '')), v_ts)
  ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    role = EXCLUDED.role,
    label = EXCLUDED.label,
    note = EXCLUDED.note,
    requested_at = EXCLUDED.requested_at,
    created_at = NOW();

  RETURN jsonb_build_object(
    'ok', true,
    'message', 'Permintaan reset password berhasil dikirim ke Admin Sarpras.',
    'request', jsonb_build_object(
      'id', v_acc.id,
      'username', v_acc.username,
      'role', v_acc.role,
      'label', v_acc.label,
      'note', TRIM(COALESCE(p_note, '')),
      'requestedAt', v_ts
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.silapor_reset_demo_accounts()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  UPDATE public.accounts
  SET username = 'user',
      password_hash = crypt('user123', gen_salt('bf')),
      updated_at = NOW()
  WHERE id = 'acc-user';

  UPDATE public.accounts
  SET username = 'admin',
      password_hash = crypt('admn123', gen_salt('bf')),
      updated_at = NOW()
  WHERE id = 'acc-admin';

  DELETE FROM public.reset_requests;
END;
$$;

GRANT EXECUTE ON FUNCTION public.silapor_list_accounts() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_authenticate(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_change_password(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_admin_update_account(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_request_reset(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_reset_demo_accounts() TO anon, authenticated;

-- ============================================================================
-- Storage Bucket untuk Foto Bukti Kerusakan (`report-evidence`)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'report-evidence',
  'report-evidence',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "report_evidence_public_read" ON storage.objects;
CREATE POLICY "report_evidence_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'report-evidence');

DROP POLICY IF EXISTS "report_evidence_public_insert" ON storage.objects;
CREATE POLICY "report_evidence_public_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'report-evidence');

DROP POLICY IF EXISTS "report_evidence_public_update" ON storage.objects;
CREATE POLICY "report_evidence_public_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'report-evidence');

DROP POLICY IF EXISTS "report_evidence_public_delete" ON storage.objects;
CREATE POLICY "report_evidence_public_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'report-evidence');

-- ============================================================================
-- Seed Data Awal (aman dijalankan berulang kali)
-- ============================================================================

INSERT INTO public.accounts (id, username, password_hash, role, label)
VALUES
  ('acc-user', 'user', crypt('user123', gen_salt('bf')), 'mahasiswa', 'Mahasiswa'),
  ('acc-admin', 'admin', crypt('admn123', gen_salt('bf')), 'admin', 'Admin Sarpras')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (account_id, role, nama, nim_nip, jabatan, email, whatsapp)
VALUES
  ('acc-user', 'mahasiswa', 'Mikhel Febian', '2509116056', 'Mahasiswa', 'mahasiswa@kampus.ac.id', '0812-5432-8910'),
  ('acc-admin', 'admin', 'Staf Sarpras', '199004122020121003', 'Koordinator Sarana Prasarana', 'sarpras@kampus.ac.id', '0811-2233-4455')
ON CONFLICT (account_id) DO NOTHING;

INSERT INTO public.reports (id, lokasi, kategori, judul, deskripsi, status, urgensi, tanggal, pelapor, nim_pelapor, teknisi, foto_url, foto_nama, alasan_penolakan)
VALUES
  ('SI-101', 'Lab Sistem Informasi 1 (Gedung SI Lt. 1)', 'Pendingin Ruangan (AC)', 'AC bocor dekat meja instruktur', 'Tetesan air AC mulai mengenai stop kontak di lantai bawah meja pengajar dan kabel proyektor, berpotensi korsleting listrik saat praktikum berlangsung.', 'Menunggu', 'Tinggi', '30 Nov 2026, 09:30 WITA', 'Mikhel Febian', '2509116056', 'Belum ditugaskan', '', 'ac_bocor_labsi1.jpg', ''),
  ('SI-102', 'Lab Komputer 1 (Gedung A Lt. 2)', 'Proyektor & Layar', 'Proyektor tidak menyala', 'Saat perkuliahan Pemrograman Web di Lab Komputer 1, proyektor tiba-tiba mati mendadak setelah 15 menit pemakaian dan lampu indikator berkedip merah.', 'Diproses', 'Tinggi', '30 Nov 2026, 09:15 WITA', 'Mikhel Febian', '2509116056', 'Pak Rahmat (Sarpras)', '', 'proyektor_lab1_error.jpg', ''),
  ('SI-100', 'Ruang Kelas C302', 'Furnitur (Meja/Kursi)', 'Kursi kuliah rusak di baris depan', 'Dua kursi kuliah engsel lipatnya patah sehingga tidak bisa dipakai mahasiswa saat kelas berlangsung.', 'Menunggu', 'Sedang', '29 Nov 2026, 13:10 WITA', 'Dr. Hendra Saputra', 'Dosen Pengampu', 'Belum ditugaskan', '', 'kursi_c302_depan.jpg', ''),
  ('SI-099', 'Ruang Kelas C302', 'Furnitur (Meja/Kursi)', 'Kursi rusak dan sandaran patah', 'Kursi baris ke-3 tidak dapat digunakan karena baut engsel lepas dan miring.', 'Ditolak', 'Rendah', '25 Nov 2026, 11:05 WITA', 'Mikhel Febian', '2509116056', '-', '', 'kursi_c302.jpg', 'Laporan duplikat. Kerusakan kursi di Ruang C302 sudah tercatat pada tiket #SI-097 dan sedang dijadwalkan penggantian.'),
  ('SI-095', 'Lab Jaringan & Hardware (Gedung B Lt. 3)', 'PC / Jaringan', 'Switch port mati di rak 2', 'Port 4 hingga 8 pada switch rak 2 tidak mendeteksi koneksi kabel LAN mahasiswa.', 'Selesai', 'Sedang', '20 Nov 2026, 08:30 WITA', 'Mikhel Febian', '2509116056', 'Pak Hendra (IT Support)', '', 'switch_rak2.jpg', '')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.assets (code, name, room, condition, report, inspected)
VALUES
  ('AST-AC-014', 'AC Split Daikin 2 PK', 'Lab SI 1 (Lantai 2)', 'Perbaikan', '1 Laporan (#SI-101)', '29 Nov 2026'),
  ('AST-PRJ-008', 'Epson EB-X51 Proyektor', 'Lab Komputer 1', 'Perbaikan', '1 Laporan (#SI-102)', '30 Nov 2026'),
  ('AST-KRS-042', 'Kursi Kuliah Chitose', 'Ruang C302', 'Rusak', '1 Laporan (#SI-099)', '25 Nov 2026'),
  ('AST-SWT-003', 'Cisco Catalyst 24-Port Switch', 'Lab Jaringan', 'Baik', 'Selesai (#SI-095)', '20 Nov 2026'),
  ('AST-AC-009', 'AC Cassette Panasonic 3 PK', 'Lab Multimedia', 'Baik', 'Tidak ada keluhan', '18 Nov 2026'),
  ('AST-WBD-011', 'Papan Tulis Kaca Magnetic', 'Ruang D104', 'Baik', 'Selesai (#SI-098)', '15 Nov 2026')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.system_settings (id, verif_limit, minor_limit, major_limit, auto_escalate, email_notify, require_reject_reason, holiday_mode)
VALUES (1, '6', '24h', '3-7', TRUE, TRUE, TRUE, FALSE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- Data Master Dinamis (Kategori Fasilitas, Ruangan/Lab, & Identitas Situs)
-- ============================================================================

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

CREATE TABLE IF NOT EXISTS public.rooms (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
