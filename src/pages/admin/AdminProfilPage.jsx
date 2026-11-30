import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Inbox,
  Settings,
  ShieldCheck,
  Timer,
  X,
} from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import ChangePasswordCard from "../../components/ChangePasswordCard";
import MotionCard from "../../components/MotionCard";
import { useApp } from "../../context/useApp";

export default function AdminProfilPage() {
  const { adminProfile, reports, resetRequests, settings, updateAdminProfile } =
    useApp();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [prevAdminProfile, setPrevAdminProfile] = useState(adminProfile);
  const [nama, setNama] = useState(adminProfile.nama);
  const [jabatan, setJabatan] = useState(adminProfile.jabatan);
  const [email, setEmail] = useState(adminProfile.email);
  const [whatsapp, setWhatsapp] = useState(adminProfile.whatsapp);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedBanner, setSavedBanner] = useState(false);

  if (adminProfile !== prevAdminProfile) {
    setPrevAdminProfile(adminProfile);
    if (!isEditing) {
      setNama(adminProfile.nama);
      setJabatan(adminProfile.jabatan);
      setEmail(adminProfile.email);
      setWhatsapp(adminProfile.whatsapp);
    }
  }

  const pendingCount = reports.filter((r) => r.status === "Menunggu").length;
  const inProgressCount = reports.filter((r) => r.status === "Diproses").length;

  const initials = (isEditing ? nama : adminProfile.nama)
    .trim()
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  const handleStartEdit = () => {
    setNama(adminProfile.nama);
    setJabatan(adminProfile.jabatan);
    setEmail(adminProfile.email);
    setWhatsapp(adminProfile.whatsapp);
    setErrorMsg("");
    setSavedBanner(false);
    setIsEditing(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanNama = nama.trim();
    const cleanJabatan = jabatan.trim();
    const cleanEmail = email.trim();

    if (!cleanNama || !cleanJabatan || !cleanEmail) {
      setErrorMsg("Nama lengkap, jabatan, dan email pengelola wajib diisi.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Format email pengelola tidak valid.");
      return;
    }

    setErrorMsg("");
    try {
      await updateAdminProfile({
        nama: cleanNama,
        jabatan: cleanJabatan,
        email: cleanEmail,
        whatsapp: whatsapp.trim(),
      });
      setIsEditing(false);
      setSavedBanner(true);
    } catch {
      setErrorMsg("Gagal menyimpan profil admin ke database.");
    }
  };

  const handleCancel = () => {
    setNama(adminProfile.nama);
    setJabatan(adminProfile.jabatan);
    setEmail(adminProfile.email);
    setWhatsapp(adminProfile.whatsapp);
    setErrorMsg("");
    setIsEditing(false);
  };

  return (
    <AdminLayout breadcrumb="Pengaturan Akun Admin">
      <div className="max-w-[1200px] w-full flex flex-col gap-6 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline">
          <div>
            <h1 className="text-[24px] md:text-[30px] font-bold text-ink tracking-tight">
              Pengaturan Akun Admin
            </h1>
            <p className="text-[14px] text-body mt-1">
              Kelola informasi profil staf pengelola sarana dan prasarana.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/admin/laporan")}
            className="self-start sm:self-auto h-[38px] px-4 rounded-full bg-surface-container-lowest border border-hairline text-ink text-[13px] font-medium hover:bg-surface-alt inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        </div>

        {savedBanner && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-badge-resolved-bg text-badge-resolved-text">
            <div className="flex items-center gap-2 text-[14px] font-medium">
              <CheckCircle2 className="w-5 h-5" />
              <span>Profil akun admin berhasil diperbarui.</span>
            </div>
            <button
              type="button"
              onClick={() => setSavedBanner(false)}
              className="hover:opacity-75 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-error-container text-on-error-container text-[13px]">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-error shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg("")}
              className="cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Profile & Password */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <MotionCard
              as="section"
              immediate
              hover={false}
              className="w-full rounded-xl bg-surface-container-lowest border border-hairline p-6 sm:p-7 flex flex-col gap-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 h-16 rounded-full bg-ink text-on-primary flex items-center justify-center shrink-0">
                    <span className="text-[20px] font-bold">
                      {initials || "SP"}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[20px] font-bold text-ink truncate">
                      {adminProfile.nama}
                    </h2>
                    <p className="text-[13px] text-body truncate flex items-center gap-1.5 mt-0.5">
                      <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                      <span>{adminProfile.jabatan}</span>
                    </p>
                  </div>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={handleStartEdit}
                    className="self-start sm:self-auto h-[38px] px-4 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[14px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Ubah Profil</span>
                  </button>
                )}
              </div>

              <div className="border-t border-hairline" />

              <form
                noValidate
                onSubmit={handleSubmit}
                className="flex flex-col gap-5"
              >
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="admin-nama"
                    className="text-[14px] font-medium text-ink"
                  >
                    Nama Lengkap Staf
                  </label>
                  <input
                    id="admin-nama"
                    type="text"
                    required
                    readOnly={!isEditing}
                    value={isEditing ? nama : adminProfile.nama}
                    onChange={(e) => setNama(e.target.value)}
                    className={`w-full rounded-lg border border-hairline px-3.5 py-2.5 text-[14px] focus:outline-none ${
                      isEditing
                        ? "bg-surface-container-lowest text-ink focus:border-primary focus:ring-2 focus:ring-primary/15"
                        : "bg-surface-alt text-body cursor-default"
                    }`}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="admin-nip"
                    className="text-[14px] font-medium text-ink"
                  >
                    NIP / ID Pengelola
                  </label>
                  <input
                    id="admin-nip"
                    type="text"
                    readOnly
                    value={adminProfile.nip}
                    className="w-full rounded-lg bg-surface-alt border border-hairline px-3.5 py-2.5 text-[14px] text-body cursor-not-allowed focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="admin-jabatan"
                    className="text-[14px] font-medium text-ink"
                  >
                    Jabatan / Unit Kerja
                  </label>
                  <input
                    id="admin-jabatan"
                    type="text"
                    required
                    readOnly={!isEditing}
                    value={isEditing ? jabatan : adminProfile.jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    className={`w-full rounded-lg border border-hairline px-3.5 py-2.5 text-[14px] focus:outline-none ${
                      isEditing
                        ? "bg-surface-container-lowest text-ink focus:border-primary focus:ring-2 focus:ring-primary/15"
                        : "bg-surface-alt text-body cursor-default"
                    }`}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="admin-email"
                    className="text-[14px] font-medium text-ink"
                  >
                    Email Pengelola
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    readOnly={!isEditing}
                    value={isEditing ? email : adminProfile.email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full rounded-lg border border-hairline px-3.5 py-2.5 text-[14px] focus:outline-none ${
                      isEditing
                        ? "bg-surface-container-lowest text-ink focus:border-primary focus:ring-2 focus:ring-primary/15"
                        : "bg-surface-alt text-body cursor-default"
                    }`}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="admin-wa"
                    className="text-[14px] font-medium text-ink"
                  >
                    No. WhatsApp / Kontak Piket
                  </label>
                  <input
                    id="admin-wa"
                    type="tel"
                    readOnly={!isEditing}
                    value={isEditing ? whatsapp : adminProfile.whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className={`w-full rounded-lg border border-hairline px-3.5 py-2.5 text-[14px] focus:outline-none ${
                      isEditing
                        ? "bg-surface-container-lowest text-ink focus:border-primary focus:ring-2 focus:ring-primary/15"
                        : "bg-surface-alt text-body cursor-default"
                    }`}
                  />
                </div>

                {isEditing && (
                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="h-[40px] sm:h-[38px] w-full sm:w-auto px-4 rounded-full bg-surface-container-lowest border border-hairline text-ink text-[14px] font-medium hover:bg-surface-alt transition-colors cursor-pointer"
                    >
                      Batalkan
                    </button>
                    <button
                      type="submit"
                      className="h-[40px] sm:h-[38px] w-full sm:w-auto px-5 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[14px] font-medium transition-colors cursor-pointer"
                    >
                      Simpan Perubahan
                    </button>
                  </div>
                )}
              </form>
            </MotionCard>

            <ChangePasswordCard role="admin" />
          </div>

          {/* Right Column: Admin Queue Summary & SLA Snapshot */}
          <aside className="lg:col-span-5 flex flex-col gap-5">
            <MotionCard
              immediate
              delay={0.05}
              hover={false}
              className="rounded-xl border border-hairline bg-surface-container-lowest p-5 flex flex-col gap-4"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-hairline">
                <div className="w-9 h-9 rounded-lg bg-badge-pending-bg text-badge-pending-text flex items-center justify-center shrink-0">
                  <Inbox className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[15px] font-bold text-ink">
                    Ringkasan Antrean Tugas
                  </h2>
                  <p className="text-[12px] text-body">
                    Tiket &amp; permintaan yang memerlukan tindakan
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-surface-alt border border-hairline">
                  <span className="text-[11px] text-muted uppercase font-semibold block">
                    Menunggu
                  </span>
                  <span className="text-[22px] font-bold text-badge-pending-text mt-0.5 block">
                    {pendingCount}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-surface-alt border border-hairline">
                  <span className="text-[11px] text-muted uppercase font-semibold block">
                    Diproses
                  </span>
                  <span className="text-[22px] font-bold text-ink mt-0.5 block">
                    {inProgressCount}
                  </span>
                </div>
              </div>

              {resetRequests.length > 0 && (
                <Link
                  to="/admin/pengaturan"
                  className="p-3 rounded-lg bg-badge-pending-bg/50 border border-badge-pending-text/30 flex items-center justify-between text-[12px] font-semibold text-badge-pending-text"
                >
                  <span>
                    {resetRequests.length} permintaan reset password masuk
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              )}

              <Link
                to="/admin/laporan"
                className="w-full h-[38px] rounded-lg bg-surface-alt border border-hairline hover:border-primary/40 text-ink text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Buka Daftar Laporan Masuk</span>
                <ArrowRight className="w-4 h-4 text-primary" />
              </Link>
            </MotionCard>

            <MotionCard
              immediate
              delay={0.1}
              hover={false}
              className="rounded-xl border border-hairline bg-surface-container-lowest p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between pb-3 border-b border-hairline">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-primary" />
                  <h2 className="text-[15px] font-bold text-ink">
                    Konfigurasi SLA Aktif
                  </h2>
                </div>
                <Link
                  to="/admin/pengaturan"
                  className="text-[12px] font-medium text-primary hover:underline inline-flex items-center gap-1"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Ubah</span>
                </Link>
              </div>

              <div className="flex flex-col gap-2.5 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="text-body">Batas Verifikasi</span>
                  <span className="font-semibold text-ink">
                    Maks. {settings.verifLimit} Jam
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body">Kendala Ringan</span>
                  <span className="font-semibold text-ink">
                    {settings.minorLimit}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body">Eskalasi Otomatis</span>
                  <span className="font-semibold text-ink">
                    {settings.autoEscalate ? "Aktif" : "Nonaktif"}
                  </span>
                </div>
              </div>
            </MotionCard>
          </aside>
        </div>
      </div>
    </AdminLayout>
  );
}
