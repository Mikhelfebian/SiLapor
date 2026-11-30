-- ============================================================================
-- Migrasi Lengkap: 340 Akun NIM (23/24/25), Session + RLS Ketat, & Master Data
-- Jalankan SELURUH script ini di Supabase Dashboard -> SQL Editor
-- Aman dijalankan berulang kali (idempotent).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Pastikan Tabel Master Data Tersedia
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

-- 2. Tabel Sesi Terverifikasi Server untuk RLS Ketat
CREATE TABLE IF NOT EXISTS public.user_sessions (
  token UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id TEXT NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('mahasiswa', 'admin')),
  nim_nip TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

-- 3. Generate 340 Akun NIM Mahasiswa:
--    - 2309116001 .. 2309116100 (100 akun)
--    - 2409116001 .. 2409116120 (120 akun)
--    - 2509116001 .. 2509116120 (120 akun; 2509116056 terhubung ke acc-user)
--    Password awal masing-masing NIM = NIM itu sendiri (di-hash bcrypt pgcrypto).
WITH nim_list AS (
  SELECT '2309116' || LPAD(n::TEXT, 3, '0') AS nim, '2023' AS angkatan
  FROM generate_series(1, 100) AS n
  UNION ALL
  SELECT '2409116' || LPAD(n::TEXT, 3, '0') AS nim, '2024' AS angkatan
  FROM generate_series(1, 120) AS n
  UNION ALL
  SELECT '2509116' || LPAD(n::TEXT, 3, '0') AS nim, '2025' AS angkatan
  FROM generate_series(1, 120) AS n
),
inserted_accounts AS (
  INSERT INTO public.accounts (id, username, password_hash, role, label)
  SELECT
    'mhs-' || nl.nim,
    nl.nim,
    crypt(nl.nim, gen_salt('bf', 4)),
    'mahasiswa',
    'Mahasiswa'
  FROM nim_list nl
  WHERE nl.nim <> '2509116056'
  ON CONFLICT (id) DO NOTHING
  RETURNING id, username
)
INSERT INTO public.profiles (account_id, role, nama, nim_nip, jabatan, email, whatsapp)
SELECT
  'mhs-' || nl.nim,
  'mahasiswa',
  'Mahasiswa ' || nl.nim,
  nl.nim,
  'Mahasiswa Angkatan ' || nl.angkatan,
  nl.nim || '@student.kampus.ac.id',
  ''
FROM nim_list nl
WHERE nl.nim <> '2509116056'
ON CONFLICT (account_id) DO NOTHING;

-- 4. Fungsi Pembaca Header Sesi (`x-silapor-session`) untuk RLS
CREATE OR REPLACE FUNCTION public.silapor_session_token()
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_headers TEXT;
  v_token TEXT;
BEGIN
  v_headers := current_setting('request.headers', true);
  IF v_headers IS NULL OR v_headers = '' THEN
    RETURN NULL;
  END IF;
  v_token := NULLIF(TRIM(COALESCE((v_headers::jsonb ->> 'x-silapor-session'), '')), '');
  RETURN v_token;
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.current_session_account_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT s.account_id
  FROM public.user_sessions s
  WHERE s.token::TEXT = public.silapor_session_token()
    AND s.expires_at > NOW()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_session_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT s.role
  FROM public.user_sessions s
  WHERE s.token::TEXT = public.silapor_session_token()
    AND s.expires_at > NOW()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_session_nim()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT s.nim_nip
  FROM public.user_sessions s
  WHERE s.token::TEXT = public.silapor_session_token()
    AND s.expires_at > NOW()
  LIMIT 1;
$$;

-- 5. Upgrade RPC Autentikasi, Sesi, Akun & Password
DROP FUNCTION IF EXISTS public.silapor_list_accounts();

CREATE OR REPLACE FUNCTION public.silapor_list_accounts()
RETURNS TABLE (
  id TEXT,
  username TEXT,
  role TEXT,
  label TEXT,
  nama TEXT,
  nim_nip TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF public.current_session_role() IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Akses ditolak: daftar akun hanya untuk Admin Sarpras.';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.username,
    a.role,
    a.label,
    COALESCE(p.nama, a.label) AS nama,
    COALESCE(p.nim_nip, '') AS nim_nip
  FROM public.accounts a
  LEFT JOIN public.profiles p ON p.account_id = a.id
  ORDER BY a.role ASC, a.username ASC;
END;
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
  v_token UUID;
BEGIN
  SELECT
    a.id,
    a.username,
    a.role,
    a.label,
    a.password_hash,
    COALESCE(p.nama, a.label) AS nama,
    COALESCE(p.nim_nip, '') AS nim_nip,
    COALESCE(p.jabatan, '') AS jabatan,
    COALESCE(p.email, '') AS email,
    COALESCE(p.whatsapp, '') AS whatsapp
  INTO v_acc
  FROM public.accounts a
  LEFT JOIN public.profiles p ON p.account_id = a.id
  WHERE LOWER(a.username) = v_id
     OR LOWER(COALESCE(p.email, '')) = v_id
     OR LOWER(COALESCE(p.nim_nip, '')) = v_id
  LIMIT 1;

  IF v_acc IS NULL OR v_acc.password_hash <> crypt(v_pass, v_acc.password_hash) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'message', 'Username/NIM atau password tidak valid. Silakan coba kembali.'
    );
  END IF;

  DELETE FROM public.user_sessions WHERE expires_at <= NOW();

  INSERT INTO public.user_sessions (account_id, role, nim_nip)
  VALUES (v_acc.id, v_acc.role, v_acc.nim_nip)
  RETURNING token INTO v_token;

  RETURN jsonb_build_object(
    'ok', true,
    'sessionToken', v_token::TEXT,
    'accountId', v_acc.id,
    'username', v_acc.username,
    'role', v_acc.role,
    'label', v_acc.label,
    'profile', jsonb_build_object(
      'nama', v_acc.nama,
      'nim_nip', v_acc.nim_nip,
      'jabatan', v_acc.jabatan,
      'email', v_acc.email,
      'whatsapp', v_acc.whatsapp
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.silapor_get_me()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_acc_id TEXT := public.current_session_account_id();
  v_acc RECORD;
BEGIN
  IF v_acc_id IS NULL THEN
    RETURN jsonb_build_object('ok', false);
  END IF;

  SELECT
    a.id,
    a.username,
    a.role,
    a.label,
    COALESCE(p.nama, a.label) AS nama,
    COALESCE(p.nim_nip, '') AS nim_nip,
    COALESCE(p.jabatan, '') AS jabatan,
    COALESCE(p.email, '') AS email,
    COALESCE(p.whatsapp, '') AS whatsapp
  INTO v_acc
  FROM public.accounts a
  LEFT JOIN public.profiles p ON p.account_id = a.id
  WHERE a.id = v_acc_id
  LIMIT 1;

  IF v_acc IS NULL THEN
    RETURN jsonb_build_object('ok', false);
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'accountId', v_acc.id,
    'username', v_acc.username,
    'role', v_acc.role,
    'label', v_acc.label,
    'profile', jsonb_build_object(
      'nama', v_acc.nama,
      'nim_nip', v_acc.nim_nip,
      'jabatan', v_acc.jabatan,
      'email', v_acc.email,
      'whatsapp', v_acc.whatsapp
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.silapor_logout()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  DELETE FROM public.user_sessions
  WHERE token::TEXT = public.silapor_session_token();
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
  v_acc_id TEXT := public.current_session_account_id();
  v_acc RECORD;
  v_new TEXT := TRIM(COALESCE(p_new_password, ''));
  v_curr TEXT := TRIM(COALESCE(p_current_password, ''));
BEGIN
  IF v_acc_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Sesi login tidak valid. Silakan masuk ulang.');
  END IF;

  SELECT id, role, password_hash INTO v_acc
  FROM public.accounts
  WHERE id = v_acc_id
  LIMIT 1;

  IF v_acc IS NULL OR v_acc.role IS DISTINCT FROM p_role THEN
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
  IF public.current_session_role() IS DISTINCT FROM 'admin' THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Akses ditolak: hanya Admin Sarpras yang dapat mengubah kredensial akun.');
  END IF;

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
    RETURN jsonb_build_object('ok', false, 'message', 'Masukkan username, NIM, atau email akun terlebih dahulu.');
  END IF;

  SELECT a.id, a.username, a.role, a.label
  INTO v_acc
  FROM public.accounts a
  LEFT JOIN public.profiles p ON p.account_id = a.id
  WHERE LOWER(a.username) = v_id
     OR LOWER(COALESCE(p.email, '')) = v_id
     OR LOWER(COALESCE(p.nim_nip, '')) = v_id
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
  IF public.current_session_role() IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Akses ditolak: hanya Admin Sarpras yang dapat mereset akun default.';
  END IF;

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

GRANT EXECUTE ON FUNCTION public.silapor_session_token() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_session_account_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_session_role() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_session_nim() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_list_accounts() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_authenticate(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_get_me() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_logout() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_change_password(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_admin_update_account(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_request_reset(TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.silapor_reset_demo_accounts() TO anon, authenticated;

-- 6. Perketat RLS Policy di Seluruh Tabel & Storage

-- profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "profiles_all_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;

CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (
    account_id = public.current_session_account_id()
    OR public.current_session_role() = 'admin'
  );

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (
    account_id = public.current_session_account_id()
    OR public.current_session_role() = 'admin'
  )
  WITH CHECK (
    account_id = public.current_session_account_id()
    OR public.current_session_role() = 'admin'
  );

-- reports
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "reports_all_access" ON public.reports;
DROP POLICY IF EXISTS "reports_select_own_or_admin" ON public.reports;
DROP POLICY IF EXISTS "reports_insert_own_or_admin" ON public.reports;
DROP POLICY IF EXISTS "reports_update_admin_only" ON public.reports;
DROP POLICY IF EXISTS "reports_delete_own_pending_or_admin" ON public.reports;

CREATE POLICY "reports_select_own_or_admin" ON public.reports
  FOR SELECT USING (
    public.current_session_role() = 'admin'
    OR (
      public.current_session_account_id() IS NOT NULL
      AND nim_pelapor = public.current_session_nim()
    )
  );

CREATE POLICY "reports_insert_own_or_admin" ON public.reports
  FOR INSERT WITH CHECK (
    public.current_session_role() = 'admin'
    OR (
      public.current_session_account_id() IS NOT NULL
      AND nim_pelapor = public.current_session_nim()
      AND status = 'Menunggu'
    )
  );

CREATE POLICY "reports_update_admin_only" ON public.reports
  FOR UPDATE USING (public.current_session_role() = 'admin')
  WITH CHECK (public.current_session_role() = 'admin');

CREATE POLICY "reports_delete_own_pending_or_admin" ON public.reports
  FOR DELETE USING (
    public.current_session_role() = 'admin'
    OR (
      public.current_session_account_id() IS NOT NULL
      AND nim_pelapor = public.current_session_nim()
      AND status = 'Menunggu'
    )
  );

-- assets
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "assets_all_access" ON public.assets;
DROP POLICY IF EXISTS "assets_select_authenticated" ON public.assets;
DROP POLICY IF EXISTS "assets_admin_write" ON public.assets;
DROP POLICY IF EXISTS "assets_admin_update" ON public.assets;
DROP POLICY IF EXISTS "assets_admin_delete" ON public.assets;

CREATE POLICY "assets_select_authenticated" ON public.assets
  FOR SELECT USING (public.current_session_account_id() IS NOT NULL);

CREATE POLICY "assets_admin_write" ON public.assets
  FOR INSERT WITH CHECK (public.current_session_role() = 'admin');

CREATE POLICY "assets_admin_update" ON public.assets
  FOR UPDATE USING (public.current_session_role() = 'admin')
  WITH CHECK (public.current_session_role() = 'admin');

CREATE POLICY "assets_admin_delete" ON public.assets
  FOR DELETE USING (public.current_session_role() = 'admin');

-- reset_requests
ALTER TABLE public.reset_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "reset_requests_all_access" ON public.reset_requests;
DROP POLICY IF EXISTS "reset_requests_admin_select" ON public.reset_requests;
DROP POLICY IF EXISTS "reset_requests_admin_delete" ON public.reset_requests;

CREATE POLICY "reset_requests_admin_select" ON public.reset_requests
  FOR SELECT USING (public.current_session_role() = 'admin');

CREATE POLICY "reset_requests_admin_delete" ON public.reset_requests
  FOR DELETE USING (public.current_session_role() = 'admin');

-- system_settings, facility_categories, rooms, site_settings (public read, admin-only write)
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "system_settings_all_access" ON public.system_settings;
DROP POLICY IF EXISTS "system_settings_public_read" ON public.system_settings;
DROP POLICY IF EXISTS "system_settings_admin_write" ON public.system_settings;

CREATE POLICY "system_settings_public_read" ON public.system_settings
  FOR SELECT USING (true);

CREATE POLICY "system_settings_admin_write" ON public.system_settings
  FOR UPDATE USING (public.current_session_role() = 'admin')
  WITH CHECK (public.current_session_role() = 'admin');

ALTER TABLE public.facility_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "facility_categories_all_access" ON public.facility_categories;
DROP POLICY IF EXISTS "facility_categories_public_read" ON public.facility_categories;
DROP POLICY IF EXISTS "facility_categories_admin_insert" ON public.facility_categories;
DROP POLICY IF EXISTS "facility_categories_admin_update" ON public.facility_categories;
DROP POLICY IF EXISTS "facility_categories_admin_delete" ON public.facility_categories;

CREATE POLICY "facility_categories_public_read" ON public.facility_categories
  FOR SELECT USING (true);
CREATE POLICY "facility_categories_admin_insert" ON public.facility_categories
  FOR INSERT WITH CHECK (public.current_session_role() = 'admin');
CREATE POLICY "facility_categories_admin_update" ON public.facility_categories
  FOR UPDATE USING (public.current_session_role() = 'admin')
  WITH CHECK (public.current_session_role() = 'admin');
CREATE POLICY "facility_categories_admin_delete" ON public.facility_categories
  FOR DELETE USING (public.current_session_role() = 'admin');

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "rooms_all_access" ON public.rooms;
DROP POLICY IF EXISTS "rooms_public_read" ON public.rooms;
DROP POLICY IF EXISTS "rooms_admin_insert" ON public.rooms;
DROP POLICY IF EXISTS "rooms_admin_update" ON public.rooms;
DROP POLICY IF EXISTS "rooms_admin_delete" ON public.rooms;

CREATE POLICY "rooms_public_read" ON public.rooms
  FOR SELECT USING (true);
CREATE POLICY "rooms_admin_insert" ON public.rooms
  FOR INSERT WITH CHECK (public.current_session_role() = 'admin');
CREATE POLICY "rooms_admin_update" ON public.rooms
  FOR UPDATE USING (public.current_session_role() = 'admin')
  WITH CHECK (public.current_session_role() = 'admin');
CREATE POLICY "rooms_admin_delete" ON public.rooms
  FOR DELETE USING (public.current_session_role() = 'admin');

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "site_settings_all_access" ON public.site_settings;
DROP POLICY IF EXISTS "site_settings_public_read" ON public.site_settings;
DROP POLICY IF EXISTS "site_settings_admin_write" ON public.site_settings;

CREATE POLICY "site_settings_public_read" ON public.site_settings
  FOR SELECT USING (true);
CREATE POLICY "site_settings_admin_write" ON public.site_settings
  FOR UPDATE USING (public.current_session_role() = 'admin')
  WITH CHECK (public.current_session_role() = 'admin');

-- Storage `report-evidence` (baca publik, upload/update/delete hanya sesi login valid)
DROP POLICY IF EXISTS "report_evidence_public_read" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_public_insert" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_public_update" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_public_delete" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_auth_insert" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_auth_update" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_auth_delete" ON storage.objects;

CREATE POLICY "report_evidence_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'report-evidence');

CREATE POLICY "report_evidence_auth_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'report-evidence'
    AND public.current_session_account_id() IS NOT NULL
  );

CREATE POLICY "report_evidence_auth_update" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'report-evidence'
    AND public.current_session_account_id() IS NOT NULL
  );

CREATE POLICY "report_evidence_auth_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'report-evidence'
    AND public.current_session_account_id() IS NOT NULL
  );

-- 7. Aktifkan Realtime untuk tabel laporan & reset password (opsional tapi disarankan)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.reports;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.reset_requests;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
