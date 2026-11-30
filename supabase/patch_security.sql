-- ============================================================================
-- SiLapor Security Hardening Patch (Findings #1, #2, #3, #5, #6, #8)
-- Jalankan SELURUH script ini di Supabase Dashboard -> SQL Editor.
-- Aman dijalankan berulang kali (idempotent).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- #1. Pin kolom identitas di `profiles` agar mahasiswa tidak bisa spoofing NIM/role
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_profile_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    NEW.account_id := OLD.account_id;
    NEW.role := OLD.role;

    IF public.current_session_role() IS DISTINCT FROM 'admin' THEN
      NEW.nim_nip := OLD.nim_nip;
      NEW.jabatan := OLD.jabatan;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_immutable_fields ON public.profiles;
CREATE TRIGGER trg_profiles_immutable_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_profile_immutability();

-- ----------------------------------------------------------------------------
-- #2. Perketat RLS Storage `report-evidence` (berbasis folder NIM pemilik, tanpa UPDATE/overwrite)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "report_evidence_public_insert" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_public_update" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_public_delete" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_auth_insert" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_auth_update" ON storage.objects;
DROP POLICY IF EXISTS "report_evidence_auth_delete" ON storage.objects;

CREATE POLICY "report_evidence_auth_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'report-evidence'
    AND (
      public.current_session_role() = 'admin'
      OR (
        public.current_session_account_id() IS NOT NULL
        AND (storage.foldername(name))[1] = public.current_session_nim()
      )
    )
  );

CREATE POLICY "report_evidence_auth_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'report-evidence'
    AND (
      public.current_session_role() = 'admin'
      OR (
        public.current_session_account_id() IS NOT NULL
        AND (storage.foldername(name))[1] = public.current_session_nim()
      )
    )
  );

-- ----------------------------------------------------------------------------
-- #3. Rate-Limiting Login + Anti-Enumerasi & Cooldown Reset Password
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
  identifier TEXT PRIMARY KEY,
  fail_count INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.auth_rate_limits ENABLE ROW LEVEL SECURITY;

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
  v_limit RECORD;
  v_token UUID;
BEGIN
  SELECT fail_count, locked_until INTO v_limit
  FROM public.auth_rate_limits
  WHERE identifier = v_id;

  IF v_limit IS NOT NULL AND v_limit.locked_until IS NOT NULL AND v_limit.locked_until > NOW() THEN
    RETURN jsonb_build_object(
      'ok', false,
      'message', 'Terlalu banyak percobaan login gagal. Coba kembali dalam 15 menit.'
    );
  END IF;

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
    INSERT INTO public.auth_rate_limits (identifier, fail_count, locked_until, updated_at)
    VALUES (v_id, 1, NULL, NOW())
    ON CONFLICT (identifier) DO UPDATE SET
      fail_count = CASE
        WHEN auth_rate_limits.locked_until IS NOT NULL AND auth_rate_limits.locked_until <= NOW() THEN 1
        ELSE auth_rate_limits.fail_count + 1
      END,
      locked_until = CASE
        WHEN (
          CASE
            WHEN auth_rate_limits.locked_until IS NOT NULL AND auth_rate_limits.locked_until <= NOW() THEN 1
            ELSE auth_rate_limits.fail_count + 1
          END
        ) >= 5 THEN NOW() + INTERVAL '15 minutes'
        ELSE NULL
      END,
      updated_at = NOW();

    RETURN jsonb_build_object(
      'ok', false,
      'message', 'Username/NIM atau password tidak valid. Silakan coba kembali.'
    );
  END IF;

  DELETE FROM public.auth_rate_limits WHERE identifier = v_id;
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
  WHERE (
    LOWER(a.username) = v_id
    OR LOWER(COALESCE(p.email, '')) = v_id
    OR LOWER(COALESCE(p.nim_nip, '')) = v_id
  )
    AND a.role = 'mahasiswa'
  LIMIT 1;

  IF v_acc IS NOT NULL THEN
    INSERT INTO public.reset_requests (id, username, role, label, note, requested_at)
    VALUES (
      v_acc.id,
      v_acc.username,
      v_acc.role,
      v_acc.label,
      LEFT(TRIM(COALESCE(p_note, '')), 200),
      v_ts
    )
    ON CONFLICT (id) DO UPDATE SET
      username = EXCLUDED.username,
      note = EXCLUDED.note,
      requested_at = EXCLUDED.requested_at,
      created_at = NOW()
    WHERE reset_requests.created_at < NOW() - INTERVAL '5 minutes';
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'message', 'Jika akun mahasiswa terdaftar, permintaan reset password telah diteruskan ke Admin Sarpras.'
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- #5. Cabut sesi lama saat password diubah atau di-reset admin
-- ----------------------------------------------------------------------------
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

  DELETE FROM public.user_sessions
  WHERE account_id = v_acc.id
    AND token::TEXT IS DISTINCT FROM public.silapor_session_token();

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
    DELETE FROM public.user_sessions WHERE account_id = p_account_id;
  END IF;

  RETURN jsonb_build_object('ok', true, 'message', 'Kredensial akun berhasil diperbarui.');
END;
$$;

-- ----------------------------------------------------------------------------
-- #6. Kunci nilai default & validasi `foto_url` saat mahasiswa insert `reports`
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_report_insert_defaults()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_nama TEXT;
BEGIN
  IF current_user IN ('anon', 'authenticated') AND public.current_session_role() IS DISTINCT FROM 'admin' THEN
    SELECT p.nama INTO v_nama
    FROM public.profiles p
    WHERE p.account_id = public.current_session_account_id()
    LIMIT 1;

    NEW.status := 'Menunggu';
    NEW.pelapor := COALESCE(NULLIF(v_nama, ''), public.current_session_nim());
    NEW.nim_pelapor := public.current_session_nim();
    NEW.teknisi := 'Menunggu verifikasi admin';
    NEW.alasan_penolakan := '';

    IF NEW.foto_url <> '' AND NEW.foto_url !~ '^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/report-evidence/' THEN
      RAISE EXCEPTION 'URL foto bukti tidak valid.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reports_enforce_defaults ON public.reports;
CREATE TRIGGER trg_reports_enforce_defaults
  BEFORE INSERT ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_report_insert_defaults();

-- ----------------------------------------------------------------------------
-- #8. Hapus tabel sensitif dari publikasi Realtime `anon` WebSocket
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime DROP TABLE public.reports;
EXCEPTION WHEN undefined_object OR invalid_parameter_value THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime DROP TABLE public.reset_requests;
EXCEPTION WHEN undefined_object OR invalid_parameter_value THEN NULL;
END $$;
