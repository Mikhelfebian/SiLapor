import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import MahasiswaLayout from "../components/MahasiswaLayout";
import ChangePasswordCard from "../components/ChangePasswordCard";
import MotionCard from "../components/MotionCard";
import { useApp } from "../context/useApp";

const BADGE_STYLES = {
  Menunggu: "bg-badge-pending-bg text-badge-pending-text",
  Diproses: "bg-badge-progress-bg text-badge-progress-text",
  Selesai: "bg-badge-resolved-bg text-badge-resolved-text",
  Ditolak: "bg-error-container text-on-error-container",
};

export default function ProfilPage() {
  const { user, reports, updateProfile } = useApp();
  const navigate = useNavigate();

  const [isEditing, setIsEditing] = useState(false);
  const [prevProfile, setPrevProfile] = useState(user);
  const [nama, setNama] = useState(user.nama);
  const [email, setEmail] = useState(user.email);
  const [whatsapp, setWhatsapp] = useState(user.whatsapp);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedBanner, setSavedBanner] = useState(false);

  if (user !== prevProfile) {
    setPrevProfile(user);
    if (!isEditing) {
      setNama(user.nama);
      setEmail(user.email);
      setWhatsapp(user.whatsapp);
    }
  }

  const myReports = reports.filter((r) => r.nimPelapor === user.nim);
  const stats = [
    { label: "Total Laporan", value: myReports.length, color: "text-ink" },
    {
      label: "Menunggu",
      value: myReports.filter((r) => r.status === "Menunggu").length,
      color: "text-badge-pending-text",
    },
    {
      label: "Diproses",
      value: myReports.filter((r) => r.status === "Diproses").length,
      color: "text-primary",
    },
    {
      label: "Selesai",
      value: myReports.filter((r) => r.status === "Selesai").length,
      color: "text-badge-resolved-text",
    },
  ];

  const initials = (isEditing ? nama : user.nama)
    .trim()
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  const handleStartEdit = () => {
    setNama(user.nama);
    setEmail(user.email);
    setWhatsapp(user.whatsapp);
    setErrorMsg("");
    setSavedBanner(false);
    setIsEditing(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanNama = nama.trim();
    const cleanEmail = email.trim();

    if (!cleanNama || !cleanEmail) {
      setErrorMsg("Nama lengkap dan email kampus wajib diisi.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Format email kampus tidak valid.");
      return;
    }

    setErrorMsg("");
    try {
      await updateProfile({
        nama: cleanNama,
        email: cleanEmail,
        whatsapp: whatsapp.trim(),
      });
      setIsEditing(false);
      setSavedBanner(true);
    } catch {
      setErrorMsg("Gagal menyimpan pembaruan profil ke database.");
    }
  };

  const handleCancel = () => {
    setNama(user.nama);
    setEmail(user.email);
    setWhatsapp(user.whatsapp);
    setErrorMsg("");
    setIsEditing(false);
  };

  return (
    <MahasiswaLayout breadcrumb="Profil Pengguna">
      <div className="max-w-[1200px] w-full flex flex-col gap-6 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline">
          <div>
            <h1 className="text-[26px] md:text-[32px] font-bold text-ink tracking-tight">
              Profil Pengguna
            </h1>
            <p className="text-[14px] text-body mt-1">
              Kelola informasi akun Anda yang terhubung dengan sistem pelaporan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/mahasiswa/lapor")}
            className="self-start sm:self-auto h-[38px] px-4 rounded-full bg-surface-container-lowest border border-hairline text-ink text-[13px] font-medium hover:bg-surface-alt inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        </div>

        {/* Ringkasan Aktivitas Pelaporan */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {stats.map((st) => (
            <div
              key={st.label}
              className="rounded-xl border border-hairline bg-surface-container-lowest p-4"
            >
              <span className="text-[11px] uppercase tracking-wider text-muted font-semibold block">
                {st.label}
              </span>
              <span className={`text-[22px] font-bold mt-1 block ${st.color}`}>
                {st.value}
              </span>
            </div>
          ))}
        </div>

        {savedBanner && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-badge-resolved-bg text-badge-resolved-text">
            <div className="flex items-center gap-2 text-[14px] font-medium">
              <CheckCircle2 className="w-5 h-5" />
              <span>Profil berhasil diperbarui.</span>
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
                      {initials || "MF"}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[20px] font-bold text-ink truncate">
                      {user.nama}
                    </h2>
                    <p className="text-[14px] text-body truncate">
                      Mahasiswa • NIM {user.nim}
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
                    htmlFor="nama"
                    className="text-[14px] font-medium text-ink"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="nama"
                    type="text"
                    readOnly={!isEditing}
                    value={isEditing ? nama : user.nama}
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
                    htmlFor="nim"
                    className="text-[14px] font-medium text-ink"
                  >
                    NIM
                  </label>
                  <input
                    id="nim"
                    type="text"
                    readOnly
                    value={user.nim}
                    className="w-full rounded-lg bg-surface-alt border border-hairline px-3.5 py-2.5 text-[14px] text-body cursor-not-allowed focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="email"
                    className="text-[14px] font-medium text-ink"
                  >
                    Email Kampus
                  </label>
                  <input
                    id="email"
                    type="email"
                    readOnly={!isEditing}
                    value={isEditing ? email : user.email}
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
                    htmlFor="whatsapp"
                    className="text-[14px] font-medium text-ink"
                  >
                    No. WhatsApp (Opsional)
                  </label>
                  <input
                    id="whatsapp"
                    type="tel"
                    readOnly={!isEditing}
                    value={isEditing ? whatsapp : user.whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="contoh: 081234567890"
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

            <ChangePasswordCard role="mahasiswa" />
          </div>

          {/* Right Column: Account Status & Recent Activity */}
          <aside className="lg:col-span-5 flex flex-col gap-5">
            <MotionCard
              immediate
              delay={0.05}
              hover={false}
              className="rounded-xl border border-hairline bg-surface-container-lowest p-5 flex flex-col gap-4"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-hairline">
                <div className="w-9 h-9 rounded-lg bg-badge-resolved-bg text-badge-resolved-text flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[15px] font-bold text-ink">
                    Status Akun &amp; Akses
                  </h2>
                  <p className="text-[12px] text-body">
                    Terverifikasi untuk Portal Mahasiswa
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="text-body">Status Sesi</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-badge-resolved-bg text-badge-resolved-text text-[11px] font-semibold">
                    Aktif
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body">Peran Pengguna</span>
                  <span className="font-semibold text-ink">Mahasiswa</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-body">Kontak WhatsApp</span>
                  <span className="font-medium text-ink">
                    {user.whatsapp || "Belum diisi"}
                  </span>
                </div>
              </div>

              <Link
                to="/mahasiswa/lapor"
                className="w-full h-[38px] rounded-lg bg-surface-alt border border-hairline hover:border-primary/40 text-ink text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4 text-primary" />
                <span>Buat Laporan Baru</span>
              </Link>
            </MotionCard>

            <MotionCard
              immediate
              delay={0.1}
              hover={false}
              className="rounded-xl border border-hairline bg-surface-container-lowest p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-ink">
                  Aktivitas Laporan Terakhir
                </h2>
                <Link
                  to="/mahasiswa/riwayat"
                  className="text-[12px] font-medium text-primary hover:underline inline-flex items-center gap-1"
                >
                  <span>Lihat Semua</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {myReports.length === 0 ? (
                <p className="text-[13px] text-body">
                  Belum ada laporan yang dikirimkan.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {myReports.slice(0, 3).map((item) => (
                    <Link
                      key={item.id}
                      to="/mahasiswa/riwayat"
                      state={{ selectedId: item.id }}
                      className="p-3 rounded-lg border border-hairline bg-surface-alt/50 hover:border-primary/40 transition-colors flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-primary">
                          #{item.id}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            BADGE_STYLES[item.status]
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="text-[13px] font-semibold text-ink truncate">
                        {item.judul}
                      </p>
                      <div className="flex items-center gap-1 text-[11px] text-muted">
                        <Clock className="w-3 h-3" />
                        <span>{item.tanggal}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </MotionCard>
          </aside>
        </div>
      </div>
    </MahasiswaLayout>
  );
}
