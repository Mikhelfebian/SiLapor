-- ============================================================================
-- SiLapor Anti-Flood & Application Rate-Limiting Patch (DDoS / Spam Defense)
-- Jalankan di Supabase Dashboard -> SQL Editor (aman dijalankan berulang kali).
-- ============================================================================

-- 1. Batasi spam insert laporan per NIM (maksimal 5 laporan per 10 menit,
--    dan maksimal 15 laporan berstatus Menunggu secara bersamaan)
CREATE OR REPLACE FUNCTION public.enforce_report_insert_defaults()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_nama TEXT;
  v_nim TEXT;
  v_recent_count INTEGER;
  v_pending_count INTEGER;
BEGIN
  IF current_user IN ('anon', 'authenticated') AND public.current_session_role() IS DISTINCT FROM 'admin' THEN
    v_nim := public.current_session_nim();

    SELECT COUNT(*) INTO v_recent_count
    FROM public.reports
    WHERE nim_pelapor = v_nim
      AND created_at > NOW() - INTERVAL '10 minutes';

    IF v_recent_count >= 5 THEN
      RAISE EXCEPTION 'Terlalu banyak laporan dikirim dalam waktu singkat. Coba lagi dalam beberapa menit.';
    END IF;

    SELECT COUNT(*) INTO v_pending_count
    FROM public.reports
    WHERE nim_pelapor = v_nim
      AND status = 'Menunggu';

    IF v_pending_count >= 15 THEN
      RAISE EXCEPTION 'Batas maksimal 15 laporan berstatus Menunggu tercapai. Tunggu verifikasi admin terlebih dahulu.';
    END IF;

    SELECT p.nama INTO v_nama
    FROM public.profiles p
    WHERE p.account_id = public.current_session_account_id()
    LIMIT 1;

    NEW.status := 'Menunggu';
    NEW.pelapor := COALESCE(NULLIF(v_nama, ''), v_nim);
    NEW.nim_pelapor := v_nim;
    NEW.teknisi := 'Menunggu verifikasi admin';
    NEW.alasan_penolakan := '';

    IF NEW.foto_url <> '' AND NEW.foto_url !~ '^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/report-evidence/' THEN
      RAISE EXCEPTION 'URL foto bukti tidak valid.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 2. Index untuk mempercepat pengecekan rate limit agar query anti-flood tetap ringan
CREATE INDEX IF NOT EXISTS idx_reports_nim_created_at
  ON public.reports (nim_pelapor, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at
  ON public.user_sessions (expires_at);
