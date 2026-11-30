import { resolveCategoryIcon } from "../config/categories";
import { SUPABASE_BUCKET, getSessionToken, supabase } from "../lib/supabase";

function escapeXml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function isTrustedFotoUrl(url) {
  if (!url || typeof url !== "string") return false;
  const supabaseOrigin = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, "");
  if (
    supabaseOrigin &&
    url.startsWith(`${supabaseOrigin}/storage/v1/object/public/${SUPABASE_BUCKET}/`)
  ) {
    return true;
  }
  return (
    url.startsWith("data:image/png;base64,") ||
    url.startsWith("data:image/jpeg;base64,") ||
    url.startsWith("data:image/webp;base64,")
  );
}

export function createEvidencePreview(code, title, subtitle) {
  const safeCode = escapeXml(code);
  const safeTitle = escapeXml(title);
  const safeSub = escapeXml(subtitle);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0F2547"/>
        <stop offset="100%" stop-color="#006948"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#bg)"/>
    <rect x="28" y="28" width="584" height="304" rx="16" fill="#FFFFFF" fill-opacity="0.08" stroke="#FFFFFF" stroke-opacity="0.22"/>
    <rect x="48" y="48" width="110" height="30" rx="15" fill="#10B981" fill-opacity="0.25"/>
    <text x="103" y="68" fill="#85F8C4" font-family="Inter, sans-serif" font-size="13" font-weight="700" text-anchor="middle">${safeCode}</text>
    <text x="48" y="158" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="24" font-weight="700">${safeTitle}</text>
    <text x="48" y="192" fill="#D7E2FF" font-family="Inter, sans-serif" font-size="15">${safeSub}</text>
    <text x="48" y="294" fill="#A39E98" font-family="Inter, sans-serif" font-size="13">Lampiran Foto Bukti Dokumentasi Kampus</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function extractStoragePathFromPublicUrl(url) {
  if (!url || typeof url !== "string") return "";
  const marker = `/storage/v1/object/public/${SUPABASE_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return "";
  const rawPath = url.slice(idx + marker.length).split("?")[0];
  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}

export function mapReportRow(row) {
  const shortLoc = (row.lokasi || "").split("(")[0].trim();
  const fallbackImg = createEvidencePreview(
    `#${row.id}`,
    row.judul || "Laporan Kerusakan",
    `${shortLoc} • ${row.foto_nama || "lampiran.jpg"}`
  );

  return {
    id: row.id,
    lokasi: row.lokasi,
    kategori: row.kategori,
    judul: row.judul,
    deskripsi: row.deskripsi,
    status: row.status,
    urgensi: row.urgensi,
    tanggal: row.tanggal,
    pelapor: row.pelapor,
    nimPelapor: row.nim_pelapor,
    teknisi: row.teknisi,
    fotoUrl: isTrustedFotoUrl(row.foto_url) ? row.foto_url : fallbackImg,
    fotoNama: row.foto_nama,
    alasanPenolakan: row.alasan_penolakan || "",
  };
}

export function mapResetRequestRow(row) {
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    label: row.label,
    note: row.note || "",
    requestedAt: row.requested_at,
  };
}

export function mapSettingsRow(row) {
  return {
    verifLimit: row.verif_limit,
    minorLimit: row.minor_limit,
    majorLimit: row.major_limit,
    autoEscalate: row.auto_escalate,
    emailNotify: row.email_notify,
    requireRejectReason: row.require_reject_reason,
    holidayMode: row.holiday_mode,
  };
}

export function mapSiteSettingsRow(row) {
  return {
    appName: row.app_name,
    tagline: row.tagline,
    shortSubtitle: row.short_subtitle,
    copyright: row.copyright,
    heroImage: row.hero_image,
    heroImageAlt: row.hero_image_alt,
  };
}

export function mapCategoryRow(row) {
  return {
    id: row.id,
    label: row.label,
    iconKey: row.icon_key,
    icon: resolveCategoryIcon(row.icon_key),
    desc: row.description,
    prefix: row.asset_prefix,
    isReportCategory: row.is_report_category,
    sortOrder: row.sort_order,
  };
}

export async function fetchAllSupabaseData() {
  if (!supabase) return null;

  const [settingsRes, categoriesRes, roomsRes, siteRes] = await Promise.all([
    supabase.from("system_settings").select("*").eq("id", 1).maybeSingle(),
    supabase
      .from("facility_categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("rooms")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase.from("site_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  if (settingsRes.error) {
    throw settingsRes.error;
  }

  const masterMissing = Boolean(
    categoriesRes.error || roomsRes.error || siteRes.error
  );

  const token = getSessionToken();
  let sessionInfo = null;
  let rlsSessionReady = true;
  let reports = [];
  let assets = [];
  let accounts = [];
  let resetRequests = [];

  if (token) {
    const meRes = await supabase.rpc("silapor_get_me");
    if (meRes.error) {
      if (meRes.error.code === "PGRST202" || meRes.error.code === "42883") {
        rlsSessionReady = false;
      } else {
        throw meRes.error;
      }
    } else if (meRes.data?.ok) {
      sessionInfo = meRes.data;
      const privCalls = [
        supabase
          .from("reports")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("assets")
          .select("*")
          .order("created_at", { ascending: false }),
      ];

      if (sessionInfo.role === "admin") {
        privCalls.push(
          supabase.rpc("silapor_list_accounts"),
          supabase
            .from("reset_requests")
            .select("*")
            .order("created_at", { ascending: false })
        );
      }

      const [reportsRes, assetsRes, accountsRes, resetRes] =
        await Promise.all(privCalls);

      const privErr =
        reportsRes.error ||
        assetsRes.error ||
        accountsRes?.error ||
        resetRes?.error;
      if (privErr) throw privErr;

      reports = (reportsRes.data || []).map(mapReportRow);
      assets = (assetsRes.data || []).map((row) => ({
        code: row.code,
        name: row.name,
        room: row.room,
        condition: row.condition,
        report: row.report,
        inspected: row.inspected,
      }));
      accounts = accountsRes?.data || [];
      resetRequests = (resetRes?.data || []).map(mapResetRequestRow);
    }
  }

  return {
    sessionInfo,
    rlsSessionReady,
    accounts,
    reports,
    assets,
    resetRequests,
    settings: settingsRes.data ? mapSettingsRow(settingsRes.data) : null,
    masterCategories: categoriesRes.error
      ? null
      : (categoriesRes.data || []).map(mapCategoryRow),
    masterRooms: roomsRes.error ? null : roomsRes.data || [],
    siteSettings:
      !siteRes.error && siteRes.data ? mapSiteSettingsRow(siteRes.data) : null,
    masterMigrated: !masterMissing && rlsSessionReady,
  };
}

export async function authenticateWithSupabase(identifier, password) {
  const { data, error } = await supabase.rpc("silapor_authenticate", {
    p_identifier: identifier,
    p_password: password,
  });
  if (error) {
    return {
      ok: false,
      message: error.message || "Gagal menghubungi server autentikasi.",
    };
  }
  return data;
}

export async function logoutFromSupabase() {
  if (!supabase) return;
  try {
    await supabase.rpc("silapor_logout");
  } catch {
    // Ignore logout RPC errors when session already expired
  }
}

export async function changePasswordWithSupabase(
  role,
  currentPassword,
  newPassword
) {
  const { data, error } = await supabase.rpc("silapor_change_password", {
    p_role: role,
    p_current_password: currentPassword,
    p_new_password: newPassword,
  });
  if (error) {
    return {
      ok: false,
      message: error.message || "Gagal memperbarui password di database.",
    };
  }
  return data;
}

export async function adminUpdateAccountWithSupabase(
  accountId,
  { username, newPassword }
) {
  const { data, error } = await supabase.rpc("silapor_admin_update_account", {
    p_account_id: accountId,
    p_username: username ?? null,
    p_new_password: newPassword?.trim() ? newPassword.trim() : null,
  });
  if (error) {
    return {
      ok: false,
      message: error.message || "Gagal memperbarui akun di database.",
    };
  }
  return data;
}

export async function requestResetWithSupabase(
  identifier,
  note,
  requestedAt
) {
  const { data, error } = await supabase.rpc("silapor_request_reset", {
    p_identifier: identifier,
    p_note: note,
    p_requested_at: requestedAt,
  });
  if (error) {
    return {
      ok: false,
      message: error.message || "Gagal mengirim permintaan reset password.",
    };
  }
  return data;
}

export async function dismissResetRequestInSupabase(accountId) {
  const { error } = await supabase
    .from("reset_requests")
    .delete()
    .eq("id", accountId);
  if (error) throw error;
}

export async function resetDemoAccountsInSupabase() {
  const { error } = await supabase.rpc("silapor_reset_demo_accounts");
  if (error) throw error;
}

export async function updateProfileInSupabase(accountId, updated) {
  const payload = {};
  if (updated.nama !== undefined) payload.nama = updated.nama;
  if (updated.nim !== undefined) payload.nim_nip = updated.nim;
  if (updated.nip !== undefined) payload.nim_nip = updated.nip;
  if (updated.jabatan !== undefined) payload.jabatan = updated.jabatan;
  if (updated.email !== undefined) payload.email = updated.email;
  if (updated.whatsapp !== undefined) payload.whatsapp = updated.whatsapp;
  payload.updated_at = new Date().toISOString();

  const { error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("account_id", accountId);
  if (error) throw error;
}

export async function uploadEvidencePhotoToStorage(reportId, ownerKey, file) {
  if (!supabase || !file) return "";
  const safeOwner = String(ownerKey || "user").replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeName = (file.name || "lampiran.jpg").replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${safeOwner}/${reportId}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || "image/jpeg",
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabase.storage
    .from(SUPABASE_BUCKET)
    .getPublicUrl(filePath);
  return data?.publicUrl || "";
}

export async function insertReportInSupabase(report) {
  const { error } = await supabase.from("reports").insert({
    id: report.id,
    lokasi: report.lokasi,
    kategori: report.kategori,
    judul: report.judul,
    deskripsi: report.deskripsi,
    status: report.status,
    urgensi: report.urgensi,
    tanggal: report.tanggal,
    pelapor: report.pelapor,
    nim_pelapor: report.nimPelapor,
    teknisi: report.teknisi,
    foto_url: report.fotoUrl,
    foto_nama: report.fotoNama,
    alasan_penolakan: report.alasanPenolakan || "",
  });
  if (error) throw error;
}

export async function deleteReportInSupabase(id, fotoUrl = "") {
  const { error } = await supabase
    .from("reports")
    .delete()
    .eq("id", id)
    .eq("status", "Menunggu");
  if (error) throw error;

  const storagePath = extractStoragePathFromPublicUrl(fotoUrl);
  if (storagePath) {
    await supabase.storage.from(SUPABASE_BUCKET).remove([storagePath]);
  }
}

export async function updateReportInSupabase(id, status, extra = {}) {
  const payload = {
    status,
    updated_at: new Date().toISOString(),
  };
  if (extra.teknisi !== undefined) payload.teknisi = extra.teknisi;
  if (extra.alasanPenolakan !== undefined) {
    payload.alasan_penolakan = extra.alasanPenolakan;
  }

  const { error } = await supabase.from("reports").update(payload).eq("id", id);
  if (error) throw error;
}

export async function insertAssetInSupabase(asset) {
  const { error } = await supabase.from("assets").insert({
    code: asset.code,
    name: asset.name,
    room: asset.room,
    condition: asset.condition,
    report: asset.report,
    inspected: asset.inspected,
  });
  if (error) throw error;
}

export async function updateAssetInSupabase(code, patch) {
  const payload = {
    ...patch,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase
    .from("assets")
    .update(payload)
    .eq("code", code);
  if (error) throw error;
}

export async function updateSettingsInSupabase(nextSettings) {
  const { error } = await supabase
    .from("system_settings")
    .update({
      verif_limit: nextSettings.verifLimit,
      minor_limit: nextSettings.minorLimit,
      major_limit: nextSettings.majorLimit,
      auto_escalate: nextSettings.autoEscalate,
      email_notify: nextSettings.emailNotify,
      require_reject_reason: nextSettings.requireRejectReason,
      holiday_mode: nextSettings.holidayMode,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);
  if (error) throw error;
}

export async function insertRoomInSupabase(name, sortOrder = 99) {
  const { data, error } = await supabase
    .from("rooms")
    .insert({ name, sort_order: sortOrder, is_active: true })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteRoomInSupabase(id) {
  const { error } = await supabase.from("rooms").delete().eq("id", id);
  if (error) throw error;
}

export async function insertCategoryInSupabase({
  label,
  iconKey = "Wrench",
  description = "",
  prefix = "FSL",
  sortOrder = 99,
}) {
  const { data, error } = await supabase
    .from("facility_categories")
    .insert({
      label,
      icon_key: iconKey,
      description,
      asset_prefix: prefix.toUpperCase(),
      is_report_category: true,
      sort_order: sortOrder,
      is_active: true,
    })
    .select("*")
    .single();
  if (error) throw error;
  return mapCategoryRow(data);
}

export async function deleteCategoryInSupabase(id) {
  const { error } = await supabase
    .from("facility_categories")
    .delete()
    .eq("id", id);
  if (error) throw error;
}
