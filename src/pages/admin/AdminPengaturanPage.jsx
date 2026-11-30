import { useMemo, useState } from "react";
import {
  Check,
  Timer,
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  KeyRound,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import MotionCard from "../../components/MotionCard";
import { CATEGORY_ICON_MAP } from "../../config/categories";
import { useApp } from "../../context/useApp";

export default function AdminPengaturanPage() {
  const {
    user,
    adminProfile,
    accounts,
    resetRequests,
    settings,
    masterCategories,
    masterRooms,
    masterMigrated,
    rlsReady,
    storageMode,
    isSupabaseConfigured,
    isLoadingDb,
    dbError,
    refreshDatabase,
    updateSettings,
    adminUpdateAccount,
    dismissResetRequest,
    resetDemoAccounts,
    addRoom,
    deleteRoom,
    addFacilityCategory,
    deleteFacilityCategory,
  } = useApp();

  const [savedMsg, setSavedMsg] = useState("");
  const [accountError, setAccountError] = useState("");
  const [newRoomName, setNewRoomName] = useState("");
  const [newCatLabel, setNewCatLabel] = useState("");
  const [newCatPrefix, setNewCatPrefix] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("Wrench");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [masterError, setMasterError] = useState("");
  const [editingAccountId, setEditingAccountId] = useState(null);
  const [editUsername, setEditUsername] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [accountSearch, setAccountSearch] = useState("");
  const [accountFilter, setAccountFilter] = useState("all");
  const [accountPage, setAccountPage] = useState(1);
  const ACCOUNTS_PER_PAGE = 12;

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    return accounts.filter((acc) => {
      const nimStr = String(acc.nim_nip || acc.username || "");
      const nameStr = String(
        acc.nama || (acc.role === "admin" ? adminProfile.nama : user.nama) || ""
      ).toLowerCase();

      if (accountFilter === "admin" && acc.role !== "admin") return false;
      if (accountFilter === "23" && !nimStr.startsWith("2309116")) return false;
      if (accountFilter === "24" && !nimStr.startsWith("2409116")) return false;
      if (accountFilter === "25" && !nimStr.startsWith("2509116")) return false;
      if (
        accountFilter === "reset" &&
        !resetRequests.some((req) => req.id === acc.id)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        acc.username.toLowerCase().includes(q) ||
        nimStr.toLowerCase().includes(q) ||
        nameStr.includes(q)
      );
    });
  }, [
    accounts,
    accountFilter,
    accountSearch,
    adminProfile.nama,
    resetRequests,
    user.nama,
  ]);

  const totalAccountPages = Math.max(
    1,
    Math.ceil(filteredAccounts.length / ACCOUNTS_PER_PAGE)
  );
  const safeAccountPage = Math.min(accountPage, totalAccountPages);
  const paginatedAccounts = useMemo(() => {
    const start = (safeAccountPage - 1) * ACCOUNTS_PER_PAGE;
    return filteredAccounts.slice(start, start + ACCOUNTS_PER_PAGE);
  }, [filteredAccounts, safeAccountPage]);
  const [prevSettings, setPrevSettings] = useState(settings);
  const [verifLimit, setVerifLimit] = useState(settings.verifLimit);
  const [minorLimit, setMinorLimit] = useState(settings.minorLimit);
  const [majorLimit, setMajorLimit] = useState(settings.majorLimit);
  const [autoEscalate, setAutoEscalate] = useState(settings.autoEscalate);
  const [emailNotify, setEmailNotify] = useState(settings.emailNotify);
  const [requireRejectReason, setRequireRejectReason] = useState(
    settings.requireRejectReason
  );
  const [holidayMode, setHolidayMode] = useState(settings.holidayMode);

  if (settings !== prevSettings) {
    setPrevSettings(settings);
    setVerifLimit(settings.verifLimit);
    setMinorLimit(settings.minorLimit);
    setMajorLimit(settings.majorLimit);
    setAutoEscalate(settings.autoEscalate);
    setEmailNotify(settings.emailNotify);
    setRequireRejectReason(settings.requireRejectReason);
    setHolidayMode(settings.holidayMode);
  }

  const showToast = (msg) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(""), 3500);
  };

  const handleSave = async () => {
    await updateSettings({
      verifLimit,
      minorLimit,
      majorLimit,
      autoEscalate,
      emailNotify,
      requireRejectReason,
      holidayMode,
    });
    showToast("Pengaturan sistem berhasil disimpan.");
  };

  const handleOpenAccountEdit = (acc) => {
    setEditingAccountId(acc.id);
    setEditUsername(acc.username);
    setEditPassword("");
    setAccountError("");
  };

  const handleSaveAccount = async (e, accId) => {
    e.preventDefault();
    setAccountError("");
    const result = await adminUpdateAccount(accId, {
      username: editUsername,
      newPassword: editPassword,
    });
    if (!result.ok) {
      setAccountError(result.message);
      return;
    }
    setEditingAccountId(null);
    setEditPassword("");
    showToast("Username / password akun berhasil diperbarui.");
  };

  return (
    <AdminLayout breadcrumb="Pengaturan Sistem">
      <div className="flex flex-col w-full pb-8">
        {savedMsg && (
          <div className="mb-5 flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-badge-resolved-bg text-badge-resolved-text">
            <div className="flex items-center gap-2 text-[14px] font-medium">
              <CheckCircle2 className="w-5 h-5" />
              <span>{savedMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setSavedMsg("")}
              className="cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-[11px] font-semibold text-primary uppercase tracking-wider">
              Konfigurasi Master Panel
            </span>
            <h1 className="text-[22px] font-bold text-ink tracking-tight mt-0.5">
              Pengaturan Sistem Sarpras
            </h1>
            <p className="text-[14px] text-body mt-0.5">
              Konfigurasi alur kerja tiket, SLA respon, notifikasi otomatis, dan
              jadwal pelaporan.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="w-full sm:w-auto self-start lg:self-auto inline-flex items-center justify-center gap-2 px-4 h-[40px] sm:h-[38px] rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[14px] font-medium cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Simpan Semua Pengaturan</span>
          </button>
        </div>

        {/* Status Koneksi Database */}
        <div className="mb-6 rounded-xl border border-hairline bg-surface-container-lowest p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                storageMode === "supabase"
                  ? "bg-badge-resolved-bg text-badge-resolved-text"
                  : "bg-badge-pending-bg text-badge-pending-text"
              }`}
            >
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[14px] font-semibold text-ink">
                  Penyimpanan Data:{" "}
                  {storageMode === "supabase"
                    ? "Supabase PostgreSQL + Storage"
                    : "Mode Demo Lokal (localStorage)"}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    storageMode === "supabase"
                      ? "bg-badge-resolved-bg text-badge-resolved-text"
                      : "bg-badge-pending-bg text-badge-pending-text"
                  }`}
                >
                  {storageMode === "supabase" ? "Terhubung" : "Offline / Lokal"}
                </span>
                {storageMode === "supabase" && rlsReady && (
                  <span className="px-2 py-0.5 rounded-full bg-surface-alt border border-hairline text-primary text-[11px] font-semibold">
                    RLS Ketat + Sinkronisasi Otomatis
                  </span>
                )}
              </div>
              <p className="text-[12px] text-body mt-0.5">
                {storageMode === "supabase"
                  ? "Laporan, inventaris aset, kredensial akun, dan foto bukti tersimpan permanen di Supabase."
                  : isSupabaseConfigured
                    ? dbError ||
                      "Kredensial Supabase terdeteksi, tetapi skema database belum tersambung."
                    : "Isi VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY di file .env lalu jalankan supabase/schema.sql untuk mengaktifkan database."}
              </p>
            </div>
          </div>
          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={async () => {
                const res = await refreshDatabase();
                showToast(
                  res.ok
                    ? "Sinkronisasi database Supabase berhasil."
                    : "Masih menggunakan mode lokal. Periksa SQL schema & .env."
                );
              }}
              disabled={isLoadingDb}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-full border border-hairline text-[12px] font-medium text-ink hover:bg-surface-alt cursor-pointer shrink-0 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingDb ? "animate-spin" : ""}`}
              />
              <span>{isLoadingDb ? "Memeriksa..." : "Sinkronkan Ulang"}</span>
            </button>
          )}
        </div>

        {/* 2-Column Settings Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: SLA */}
          <MotionCard
            immediate
            hover={false}
            className="lg:col-span-7 bg-surface-container-lowest border border-hairline rounded-xl p-6 flex flex-col gap-5"
          >
            <div className="flex items-center justify-between pb-4 border-b border-hairline">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-secondary-fixed/60 text-secondary flex items-center justify-center">
                  <Timer className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[16px] font-bold text-ink">
                    Konfigurasi Waktu Respon &amp; SLA Tiket
                  </h2>
                  <p className="text-[12px] text-body">
                    Batas penanganan maksimum sebelum tiket ditandai terlambat.
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-badge-resolved-bg text-badge-resolved-text text-[11px] font-semibold">
                Aktif
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[14px] font-medium text-ink">
                Batas Waktu Verifikasi Laporan Masuk
              </label>
              <select
                value={verifLimit}
                onChange={(e) => setVerifLimit(e.target.value)}
                className="w-full h-[40px] px-3 bg-surface-container-lowest border border-hairline rounded-lg text-[14px] text-ink focus:outline-none focus:border-primary"
              >
                <option value="4">Maksimal 4 Jam (Hari Kerja)</option>
                <option value="6">Maksimal 6 Jam (Hari Kerja)</option>
                <option value="12">Maksimal 12 Jam (Hari Kerja)</option>
                <option value="24">1 x 24 Jam Kalender</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[14px] font-medium text-ink">
                Target Penyelesaian Kendala Ringan
              </label>
              <select
                value={minorLimit}
                onChange={(e) => setMinorLimit(e.target.value)}
                className="w-full h-[40px] px-3 bg-surface-container-lowest border border-hairline rounded-lg text-[14px] text-ink focus:outline-none focus:border-primary"
              >
                <option value="12h">12 Jam Kalender</option>
                <option value="24h">1 x 24 Jam</option>
                <option value="48h">2 x 24 Jam</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[14px] font-medium text-ink">
                Target Penyelesaian Kendala Berat / Pengadaan
              </label>
              <select
                value={majorLimit}
                onChange={(e) => setMajorLimit(e.target.value)}
                className="w-full h-[40px] px-3 bg-surface-container-lowest border border-hairline rounded-lg text-[14px] text-ink focus:outline-none focus:border-primary"
              >
                <option value="3-5">3 - 5 Hari Kerja</option>
                <option value="3-7">3 - 7 Hari Kerja</option>
                <option value="14">Maksimal 14 Hari Kalender</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-hairline">
              <div className="pr-4">
                <span className="text-[14px] font-medium text-ink block">
                  Eskalasi Otomatis ke Koordinator Sarpras
                </span>
                <span className="text-[12px] text-body">
                  Naikkan prioritas tiket secara otomatis jika melewati batas
                  SLA.
                </span>
              </div>
              <input
                type="checkbox"
                checked={autoEscalate}
                onChange={(e) => setAutoEscalate(e.target.checked)}
                className="w-5 h-5 accent-primary cursor-pointer"
              />
            </div>
          </MotionCard>

          {/* Right: Notifikasi & Jadwal */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <MotionCard
              immediate
              delay={0.05}
              hover={false}
              className="bg-surface-container-lowest border border-hairline rounded-xl p-6 flex flex-col gap-4"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-hairline">
                <div className="w-9 h-9 rounded-lg bg-badge-pending-bg text-badge-pending-text flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[16px] font-bold text-ink">
                    Notifikasi Otomatis
                  </h2>
                  <p className="text-[12px] text-body">
                    Pelapor Mahasiswa &amp; Dosen
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer text-[13px]">
                <input
                  type="checkbox"
                  checked={emailNotify}
                  onChange={(e) => setEmailNotify(e.target.checked)}
                  className="mt-1 accent-primary"
                />
                <span>
                  <strong className="text-ink block">
                    Notifikasi Email Status Tiket
                  </strong>
                  <span className="text-body">
                    Kirim email otomatis saat status berubah.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer text-[13px]">
                <input
                  type="checkbox"
                  checked={requireRejectReason}
                  onChange={(e) => setRequireRejectReason(e.target.checked)}
                  className="mt-1 accent-primary"
                />
                <span>
                  <strong className="text-ink block">
                    Wajibkan Alasan Penolakan Tiket
                  </strong>
                  <span className="text-body">
                    Admin wajib mengisi keterangan jika menolak laporan.
                  </span>
                </span>
              </label>
            </MotionCard>

            <MotionCard
              immediate
              delay={0.1}
              hover={false}
              className="bg-surface-container-lowest border border-hairline rounded-xl p-6 flex flex-col gap-4"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-hairline">
                <div className="w-9 h-9 rounded-lg bg-badge-resolved-bg text-badge-resolved-text flex items-center justify-center">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[16px] font-bold text-ink">
                    Jadwal &amp; Batas Pelaporan
                  </h2>
                  <p className="text-[12px] text-body">
                    Kontrol ketersediaan formulir
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="pr-4">
                  <span className="text-[14px] font-medium text-ink block">
                    Mode Libur Semester
                  </span>
                  <span className="text-[12px] text-body">
                    Tampilkan informasi jeda operasional pada form pelaporan.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={holidayMode}
                  onChange={(e) => setHolidayMode(e.target.checked)}
                  className="w-5 h-5 accent-primary cursor-pointer"
                />
              </div>
            </MotionCard>
          </div>
        </div>

        {/* Manajemen Akun & Reset Password */}
        <MotionCard
          immediate
          delay={0.12}
          hover={false}
          className="mt-6 bg-surface-container-lowest border border-hairline rounded-xl p-6 flex flex-col gap-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hairline">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-surface-alt text-primary flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-[16px] font-bold text-ink">
                  Manajemen Akun &amp; Reset Password ({accounts.length})
                </h2>
                <p className="text-[12px] text-body">
                  Kelola akun Mahasiswa (NIM 23/24/25) dan Admin, termasuk ubah
                  username atau reset password.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await resetDemoAccounts();
                setEditingAccountId(null);
                showToast("Akun dikembalikan ke kredensial awal.");
              }}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-full border border-hairline text-[12px] font-medium text-body hover:text-ink hover:bg-surface-alt cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ke Default</span>
            </button>
          </div>

          {accountError && (
            <div className="px-3.5 py-2.5 rounded-lg bg-error-container text-on-error-container text-[13px]">
              {accountError}
            </div>
          )}

          {resetRequests.length > 0 && (
            <div className="rounded-xl border border-badge-pending-text/30 bg-badge-pending-bg/45 p-4 flex flex-col gap-3">
              <span className="text-[12px] font-bold text-badge-pending-text uppercase tracking-wider">
                Permintaan Reset Password Masuk ({resetRequests.length})
              </span>
              <div className="flex flex-col gap-2">
                {resetRequests.map((req) => {
                  const targetAcc = accounts.find((a) => a.id === req.id);
                  return (
                    <div
                      key={req.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg bg-surface-container-lowest border border-hairline p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink">
                          {req.label} •{" "}
                          <span className="font-mono text-primary">
                            {req.username}
                          </span>
                        </p>
                        <p className="text-[11px] text-body">
                          Diajukan: {req.requestedAt}
                          {req.note ? ` • Catatan: ${req.note}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await dismissResetRequest(req.id);
                          }}
                          className="h-[30px] px-3 rounded-full border border-hairline text-[12px] text-body hover:text-ink hover:bg-surface-alt cursor-pointer"
                        >
                          Abaikan
                        </button>
                        {targetAcc && (
                          <button
                            type="button"
                            onClick={() => handleOpenAccountEdit(targetAcc)}
                            className="h-[30px] px-3 rounded-lg bg-primary text-on-primary text-[12px] font-medium hover:bg-accent-hover cursor-pointer"
                          >
                            Proses Reset
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Search & Filter Angkatan/Peran */}
          <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={accountSearch}
                onChange={(e) => {
                  setAccountSearch(e.target.value);
                  setAccountPage(1);
                }}
                placeholder="Cari NIM, username, atau nama..."
                className="w-full h-[38px] pl-9 pr-3 rounded-lg border border-hairline bg-surface-container-lowest text-[13px] text-ink focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "all", label: "Semua" },
                { key: "23", label: "Angkatan '23" },
                { key: "24", label: "Angkatan '24" },
                { key: "25", label: "Angkatan '25" },
                { key: "admin", label: "Admin" },
                { key: "reset", label: `Minta Reset (${resetRequests.length})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setAccountFilter(tab.key);
                    setAccountPage(1);
                  }}
                  className={`px-3 py-1 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                    accountFilter === tab.key
                      ? "bg-ink text-surface-container-lowest"
                      : "bg-surface-alt text-body border border-hairline hover:bg-surface-container"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {paginatedAccounts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-hairline py-8 text-center text-[13px] text-body">
              Tidak ada akun yang cocok dengan pencarian atau filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedAccounts.map((acc) => {
                const displayName =
                  acc.nama ||
                  (acc.role === "admin" ? adminProfile.nama : user.nama);
                const isEditingAcc = editingAccountId === acc.id;

                return (
                  <div
                    key={acc.id}
                    className="rounded-xl border border-hairline bg-surface-alt/50 p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            acc.role === "admin"
                              ? "bg-badge-progress-bg text-ink"
                              : "bg-badge-resolved-bg text-badge-resolved-text"
                          }`}
                        >
                          {acc.label}
                        </span>
                        <h3 className="text-[15px] font-bold text-ink mt-1.5 truncate">
                          {displayName}
                        </h3>
                        <p className="text-[12px] text-body mt-0.5">
                          Username:{" "}
                          <span className="font-mono font-semibold text-ink">
                            {acc.username}
                          </span>
                        </p>
                        {acc.nim_nip && (
                          <p className="text-[11px] text-muted mt-0.5">
                            NIM/NIP: <span className="font-mono">{acc.nim_nip}</span>
                          </p>
                        )}
                      </div>
                      {!isEditingAcc && (
                        <button
                          type="button"
                          onClick={() => handleOpenAccountEdit(acc)}
                          className="inline-flex items-center gap-1.5 h-[34px] px-3 rounded-lg bg-surface-container-lowest border border-hairline text-[12px] font-medium text-ink hover:border-primary hover:text-primary transition-colors cursor-pointer shrink-0"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>

                    {isEditingAcc && (
                      <form
                        onSubmit={(e) => handleSaveAccount(e, acc.id)}
                        className="pt-3 border-t border-hairline flex flex-col gap-3"
                      >
                        <div className="flex flex-col gap-1">
                          <label className="text-[12px] font-medium text-ink">
                            Username
                          </label>
                          <input
                            type="text"
                            required
                            value={editUsername}
                            onChange={(e) => setEditUsername(e.target.value)}
                            className="h-[36px] px-3 rounded-lg border border-hairline bg-surface-container-lowest text-[13px] text-ink focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[12px] font-medium text-ink">
                            Password Baru (Kosongkan jika tidak diubah)
                          </label>
                          <input
                            type="password"
                            value={editPassword}
                            onChange={(e) => setEditPassword(e.target.value)}
                            placeholder="Minimal 6 karakter"
                            className="h-[36px] px-3 rounded-lg border border-hairline bg-surface-container-lowest text-[13px] text-ink focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAccountId(null);
                              setAccountError("");
                            }}
                            className="h-[32px] px-3 rounded-full border border-hairline bg-surface-container-lowest text-[12px] font-medium text-ink hover:bg-surface-alt cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            className="h-[32px] px-3.5 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[12px] font-medium cursor-pointer"
                          >
                            Simpan Akun
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {totalAccountPages > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-hairline text-[12px] text-body">
              <span>
                Menampilkan {(safeAccountPage - 1) * ACCOUNTS_PER_PAGE + 1}–
                {Math.min(
                  safeAccountPage * ACCOUNTS_PER_PAGE,
                  filteredAccounts.length
                )}{" "}
                dari {filteredAccounts.length} akun
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeAccountPage <= 1}
                  onClick={() => setAccountPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 h-[32px] px-3 rounded-lg border border-hairline bg-surface-container-lowest text-ink hover:bg-surface-alt disabled:opacity-50 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <span className="font-mono text-ink">
                  {safeAccountPage} / {totalAccountPages}
                </span>
                <button
                  type="button"
                  disabled={safeAccountPage >= totalAccountPages}
                  onClick={() =>
                    setAccountPage((p) => Math.min(totalAccountPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 h-[32px] px-3 rounded-lg border border-hairline bg-surface-container-lowest text-ink hover:bg-surface-alt disabled:opacity-50 cursor-pointer"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </MotionCard>

        {/* Data Master Ruangan & Kategori Fasilitas (Database) */}
        <MotionCard
          immediate
          delay={0.14}
          hover={false}
          className="mt-6 bg-surface-container-lowest border border-hairline rounded-xl p-6 flex flex-col gap-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hairline">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#ECFDF5] text-accent-hover flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-[16px] font-bold text-ink">
                  Data Master Ruangan &amp; Kategori Fasilitas
                </h2>
                <p className="text-[12px] text-body">
                  Daftar ruangan dan kategori ini dipakai otomatis oleh formulir
                  pelaporan mahasiswa dan inventaris aset.
                </p>
              </div>
            </div>
            {storageMode === "supabase" && !masterMigrated && (
              <span className="self-start sm:self-auto px-2.5 py-1 rounded-full bg-badge-pending-bg text-badge-pending-text text-[11px] font-semibold inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Jalankan supabase/migrate_nim_rls.sql
              </span>
            )}
          </div>

          {masterError && (
            <div className="px-3.5 py-2.5 rounded-lg bg-error-container text-on-error-container text-[13px]">
              {masterError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Master Ruangan */}
            <div className="rounded-xl border border-hairline bg-surface-alt/40 p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary" />
                <h3 className="text-[14px] font-bold text-ink">
                  Daftar Ruangan / Lab ({masterRooms.length})
                </h3>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setMasterError("");
                  const res = await addRoom(newRoomName);
                  if (!res.ok) {
                    setMasterError(res.message);
                    return;
                  }
                  setNewRoomName("");
                  showToast("Ruangan baru berhasil ditambahkan ke database.");
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="Tambah ruangan, misal: Ruang Kelas D201"
                  className="flex-1 h-[36px] px-3 rounded-lg border border-hairline bg-surface-container-lowest text-[13px] text-ink focus:outline-none focus:border-primary"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 h-[36px] px-3 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[12px] font-medium cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </form>

              <div className="flex flex-col gap-1.5 max-h-[240px] overflow-y-auto pr-1">
                {masterRooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface-container-lowest border border-hairline text-[13px]"
                  >
                    <span className="text-ink truncate">{room.name}</span>
                    {masterRooms.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Hapus ${room.name}`}
                        onClick={async () => {
                          await deleteRoom(room.id);
                          showToast(`Ruangan "${room.name}" dihapus.`);
                        }}
                        className="text-muted hover:text-error p-1 rounded cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Master Kategori Fasilitas */}
            <div className="rounded-xl border border-hairline bg-surface-alt/40 p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-accent-hover" />
                <h3 className="text-[14px] font-bold text-ink">
                  Kategori Fasilitas &amp; Kode Aset ({masterCategories.length})
                </h3>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setMasterError("");
                  const res = await addFacilityCategory({
                    label: newCatLabel,
                    prefix: newCatPrefix,
                    iconKey: newCatIcon,
                    description: newCatDesc,
                  });
                  if (!res.ok) {
                    setMasterError(res.message);
                    return;
                  }
                  setNewCatLabel("");
                  setNewCatPrefix("");
                  setNewCatDesc("");
                  showToast("Kategori fasilitas baru berhasil disimpan.");
                }}
                className="flex flex-col gap-2"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newCatLabel}
                    onChange={(e) => setNewCatLabel(e.target.value)}
                    placeholder="Nama kategori baru"
                    className="sm:col-span-6 h-[36px] px-3 rounded-lg border border-hairline bg-surface-container-lowest text-[13px] text-ink focus:outline-none focus:border-primary"
                  />
                  <input
                    type="text"
                    maxLength={5}
                    value={newCatPrefix}
                    onChange={(e) => setNewCatPrefix(e.target.value)}
                    placeholder="Kode (FSL)"
                    className="sm:col-span-3 h-[36px] px-3 rounded-lg border border-hairline bg-surface-container-lowest font-mono text-[13px] uppercase text-ink focus:outline-none focus:border-primary"
                  />
                  <select
                    value={newCatIcon}
                    onChange={(e) => setNewCatIcon(e.target.value)}
                    aria-label="Ikon kategori"
                    className="sm:col-span-3 h-[36px] px-2 rounded-lg border border-hairline bg-surface-container-lowest text-[12px] text-ink focus:outline-none focus:border-primary"
                  >
                    {Object.keys(CATEGORY_ICON_MAP).map((key) => (
                      <option key={key} value={key}>
                        {key}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    placeholder="Deskripsi singkat (opsional)"
                    className="flex-1 h-[36px] px-3 rounded-lg border border-hairline bg-surface-container-lowest text-[13px] text-ink focus:outline-none focus:border-primary"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 h-[36px] px-3 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[12px] font-medium cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah</span>
                  </button>
                </div>
              </form>

              <div className="flex flex-col gap-1.5 max-h-[210px] overflow-y-auto pr-1">
                {masterCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface-container-lowest border border-hairline text-[13px]"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-surface-alt font-mono text-[11px] font-semibold text-primary shrink-0">
                        {cat.prefix}
                      </span>
                      <span className="text-ink truncate">{cat.label}</span>
                    </div>
                    {masterCategories.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Hapus ${cat.label}`}
                        onClick={async () => {
                          await deleteFacilityCategory(cat.id);
                          showToast(`Kategori "${cat.label}" dihapus.`);
                        }}
                        className="text-muted hover:text-error p-1 rounded cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </MotionCard>
      </div>
    </AdminLayout>
  );
}
