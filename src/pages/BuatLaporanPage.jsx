import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import {
  Info,
  ChevronDown,
  Camera,
  Trash2,
  Send,
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  ArrowRight,
  FileText,
} from "lucide-react";
import MahasiswaLayout from "../components/MahasiswaLayout";
import MotionCard from "../components/MotionCard";
import { useApp } from "../context/useApp";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png"];

const URGENCY_OPTIONS = [
  {
    value: "Rendah",
    label: "Rendah",
    hint: "Tidak mengganggu aktivitas",
    activeClass: "bg-surface-alt border-ink/40 text-ink font-semibold",
    badgeClass: "bg-surface-alt text-body",
  },
  {
    value: "Sedang",
    label: "Sedang",
    hint: "Perlu perbaikan segera",
    activeClass:
      "bg-badge-pending-bg border-badge-pending-text text-badge-pending-text font-semibold",
    badgeClass: "bg-badge-pending-bg text-badge-pending-text",
  },
  {
    value: "Tinggi",
    label: "Tinggi",
    hint: "Berisiko / menghambat kelas",
    activeClass:
      "bg-error-container border-error text-error font-semibold",
    badgeClass: "bg-error-container text-error",
  },
];

const BADGE_STYLES = {
  Menunggu: "bg-badge-pending-bg text-badge-pending-text",
  Diproses: "bg-badge-progress-bg text-badge-progress-text",
  Selesai: "bg-badge-resolved-bg text-badge-resolved-text",
  Ditolak: "bg-error-container text-on-error-container",
};

export default function BuatLaporanPage() {
  const { user, reports, addReport, settings, facilityCategories, roomOptions } =
    useApp();
  const navigate = useNavigate();

  const [lokasi, setLokasi] = useState("");
  const [customLokasi, setCustomLokasi] = useState("");
  const [kategori, setKategori] = useState("");
  const [urgensi, setUrgensi] = useState("Sedang");
  const [deskripsi, setDeskripsi] = useState("");
  const [fotoFile, setFotoFile] = useState(null);
  const [fotoUrl, setFotoUrl] = useState("");
  const [fotoNama, setFotoNama] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const myRecentReports = reports
    .filter((r) => r.nimPelapor === user.nim)
    .slice(0, 2);

  const previewLokasi =
    lokasi === "__custom__"
      ? customLokasi.trim() || "Lokasi ruangan kustom"
      : lokasi || "Lokasi belum dipilih";

  const activeUrgencyBadge =
    URGENCY_OPTIONS.find((u) => u.value === urgensi)?.badgeClass ||
    "bg-badge-pending-bg text-badge-pending-text";

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrorMsg("Format foto tidak valid. Harap unggah file JPG atau PNG.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMsg("Ukuran foto melebihi batas maksimal 5MB.");
      e.target.value = "";
      return;
    }

    setErrorMsg("");
    setFotoFile(file);
    setFotoNama(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => setFotoUrl(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleCancel = () => {
    setLokasi("");
    setCustomLokasi("");
    setKategori("");
    setUrgensi("Sedang");
    setDeskripsi("");
    setFotoFile(null);
    setFotoUrl("");
    setFotoNama("");
    setErrorMsg("");
    navigate("/mahasiswa/riwayat", {
      state: { infoToast: "Pengisian dibatalkan, laporan tidak disimpan." },
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const resolvedLokasi =
      lokasi === "__custom__" ? customLokasi.trim() : lokasi;

    if (!resolvedLokasi || !kategori || !deskripsi.trim() || !fotoUrl) {
      setErrorMsg(
        "Data laporan belum lengkap. Pastikan lokasi, kategori, deskripsi, dan foto bukti sudah diisi."
      );
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const res = await addReport({
        lokasi: resolvedLokasi,
        kategori,
        urgensi,
        deskripsi: deskripsi.trim(),
        fotoFile,
        fotoUrl,
        fotoNama,
      });

      if (!res?.ok) {
        setErrorMsg(res?.message || "Gagal mengirim laporan ke server.");
        setIsSubmitting(false);
        return;
      }

      navigate("/mahasiswa/riwayat", {
        state: {
          toast: "Laporan berhasil dikirim (status Menunggu).",
          selectedId: res.report.id,
        },
      });
    } catch {
      setErrorMsg("Terjadi gangguan koneksi saat mengirim laporan.");
      setIsSubmitting(false);
    }
  };

  return (
    <MahasiswaLayout breadcrumb="Buat Laporan">
      <div className="max-w-[1200px] w-full flex flex-col gap-6">
        <div className="pb-4 border-b border-hairline">
          <h1 className="text-[24px] md:text-[30px] font-bold text-ink tracking-tight">
            Buat Laporan Kerusakan
          </h1>
          <p className="text-[14px] text-body mt-1">
            Lengkapi seluruh data di bawah ini agar tim sarpras dapat segera
            menindaklanjuti.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Main Form */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {settings.holidayMode && (
              <div className="flex items-start gap-3 p-3.5 bg-badge-pending-bg text-badge-pending-text rounded-lg border border-badge-pending-text/20">
                <CalendarClock className="w-5 h-5 shrink-0 mt-0.5" />
                <p className="text-[13px] leading-snug">
                  <strong>Mode Libur Semester Aktif:</strong> Laporan tetap
                  dicatat dengan status Menunggu dan diprioritaskan pada jadwal
                  operasional berikutnya.
                </p>
              </div>
            )}

            {/* Info Banner */}
            <div className="flex items-start gap-3 p-3.5 bg-[#ECFDF5] text-accent-hover rounded-lg border border-primary/15">
              <Info className="w-5 h-5 shrink-0 mt-0.5 text-primary-container" />
              <p className="text-[14px] leading-snug">
                Laporan yang disertai foto jelas akan diverifikasi admin dalam{" "}
                <span className="font-semibold">
                  maksimal {settings.verifLimit} jam kerja
                </span>
                .
              </p>
            </div>

            {/* Validation Error */}
            {errorMsg && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-error-container text-on-error-container text-[13px]">
                <AlertCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <MotionCard
              as="form"
              noValidate
              immediate
              hover={false}
              onSubmit={handleSubmit}
              className="bg-surface-container-lowest border border-hairline rounded-xl p-5 sm:p-6 md:p-7 flex flex-col gap-5"
            >
              {/* Lokasi */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="lokasi"
                  className="text-[14px] font-medium text-ink flex items-center justify-between"
                >
                  <span>
                    Lokasi Ruangan <span className="text-error">*</span>
                  </span>
                  <span className="text-[12px] text-muted font-normal">
                    Area fasilitas kampus
                  </span>
                </label>
                <div className="relative">
                  <select
                    id="lokasi"
                    value={lokasi}
                    onChange={(e) => setLokasi(e.target.value)}
                    className="w-full h-[42px] px-3.5 pr-10 bg-surface-container-lowest border border-hairline rounded-lg text-[14px] text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 appearance-none cursor-pointer"
                  >
                    <option value="">
                      Pilih ruangan, misal: Lab Komputer 1, Ruang C302
                    </option>
                    {roomOptions.map((room) => (
                      <option key={room} value={room}>
                        {room}
                      </option>
                    ))}
                    <option value="__custom__">
                      + Tulis lokasi ruangan lain...
                    </option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                {lokasi === "__custom__" && (
                  <input
                    type="text"
                    value={customLokasi}
                    onChange={(e) => setCustomLokasi(e.target.value)}
                    placeholder="Masukkan nama ruangan atau area fasilitas kampus"
                    className="mt-1.5 w-full h-[42px] px-3.5 bg-surface-container-lowest border border-hairline rounded-lg text-[14px] text-ink placeholder:text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                )}
              </div>

              {/* Kategori */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-medium text-ink">
                    Kategori Kerusakan <span className="text-error">*</span>
                  </span>
                  {kategori && (
                    <span className="text-[12px] text-primary font-medium hidden sm:inline">
                      Dipilih: {kategori}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {facilityCategories.map(({ label, icon: Icon }) => {
                    const active = kategori === label;
                    return (
                      <motion.button
                        key={label}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setKategori(label)}
                        className={`h-10 px-3 rounded-lg border text-[13px] flex items-center gap-2 transition-colors cursor-pointer ${
                          active
                            ? "bg-[#ECFDF5] border-primary text-accent-hover font-medium"
                            : "bg-surface-container-lowest border-hairline text-body hover:bg-surface-alt"
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? "text-accent-hover" : "text-muted"
                          }`}
                        />
                        <span className="truncate">{label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Tingkat Urgensi */}
              <div className="flex flex-col gap-2">
                <span className="text-[14px] font-medium text-ink">
                  Tingkat Urgensi
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {URGENCY_OPTIONS.map((opt) => {
                    const active = urgensi === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setUrgensi(opt.value)}
                        className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? opt.activeClass
                            : "bg-surface-container-lowest border-hairline text-body hover:bg-surface-alt"
                        }`}
                      >
                        <div className="text-[13px] font-semibold leading-tight">
                          {opt.label}
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          {opt.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Deskripsi */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="deskripsi"
                  className="text-[14px] font-medium text-ink"
                >
                  Deskripsi Kerusakan <span className="text-error">*</span>
                </label>
                <textarea
                  id="deskripsi"
                  rows={4}
                  maxLength={500}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Jelaskan kendala secara singkat dan jelas..."
                  className="w-full p-3.5 bg-surface-container-lowest border border-hairline rounded-lg text-[14px] text-ink placeholder:text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 resize-y"
                />
                <div className="flex items-center justify-between text-[12px] text-muted">
                  <span>
                    Uraikan gejala visual atau suara yang teridentifikasi
                  </span>
                  <span>{deskripsi.length}/500</span>
                </div>
              </div>

              {/* Upload Foto */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[14px] font-medium text-ink">
                  Unggah Foto Bukti <span className="text-error">*</span>
                </span>
                <div className="relative bg-surface-alt hover:bg-[#ECFDF5]/40 border border-dashed border-hairline rounded-xl p-6 flex flex-col items-center justify-center text-center transition-colors">
                  {!fotoUrl ? (
                    <>
                      <input
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={handleFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                      <div className="w-10 h-10 rounded-full bg-[#ECFDF5] text-accent-hover flex items-center justify-center mb-2">
                        <Camera className="w-5 h-5" />
                      </div>
                      <span className="text-[14px] font-medium text-ink">
                        Klik untuk pilih foto atau seret ke sini
                      </span>
                      <span className="text-[12px] text-muted mt-0.5">
                        Format JPG atau PNG, ukuran maksimal 5MB
                      </span>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <img
                        src={fotoUrl}
                        alt="Pratinjau Foto"
                        className="w-32 h-24 object-cover rounded-lg border border-hairline"
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] font-medium text-ink max-w-[200px] truncate">
                          {fotoNama}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setFotoFile(null);
                            setFotoUrl("");
                            setFotoNama("");
                          }}
                          className="text-error hover:bg-error-container/40 p-1 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-hairline flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isSubmitting}
                  className="h-[40px] sm:h-[38px] w-full sm:w-auto px-5 rounded-full bg-surface-container-lowest border border-hairline hover:bg-surface-alt text-ink text-[14px] font-medium transition-colors cursor-pointer disabled:opacity-60"
                >
                  Batalkan
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-[40px] sm:h-[38px] w-full sm:w-auto px-6 rounded-lg bg-primary-container hover:bg-accent-hover text-on-primary text-[14px] font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-70"
                >
                  <span>{isSubmitting ? "Mengirim..." : "Kirim Laporan"}</span>
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </MotionCard>
          </div>

          {/* Right Column: Live Ticket Preview, Tips & Recent Reports */}
          <aside className="lg:col-span-5 flex flex-col gap-5">
            {/* Live Preview */}
            <MotionCard
              immediate
              delay={0.05}
              hover={false}
              className="bg-surface-container-lowest border border-hairline rounded-xl p-5 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-hairline">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  <h2 className="text-[15px] font-bold text-ink">
                    Pratinjau Tiket Anda
                  </h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-badge-pending-bg text-badge-pending-text text-[11px] font-medium">
                  Menunggu
                </span>
              </div>

              <div className="flex flex-col gap-3 text-[13px]">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-muted font-medium block">
                    Judul Otomatis
                  </span>
                  <span className="font-semibold text-ink">
                    {kategori
                      ? `${kategori} - ${previewLokasi.split("(")[0].trim()}`
                      : "Pilih kategori & lokasi ruangan"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 p-3 rounded-lg bg-surface-alt border border-hairline">
                  <div>
                    <span className="text-[11px] text-muted block">Pelapor</span>
                    <span className="font-medium text-ink truncate block">
                      {user.nama}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted block">Urgensi</span>
                    <span
                      className={`inline-flex mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${activeUrgencyBadge}`}
                    >
                      {urgensi}
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] uppercase tracking-wider text-muted font-medium block mb-1">
                    Ringkasan Deskripsi
                  </span>
                  <p className="text-[13px] text-body leading-relaxed line-clamp-3">
                    {deskripsi.trim() ||
                      "Deskripsi kerusakan yang Anda tulis akan muncul di sini..."}
                  </p>
                </div>

                {fotoUrl && (
                  <img
                    src={fotoUrl}
                    alt="Preview lampiran"
                    className="w-full h-32 object-cover rounded-lg border border-hairline"
                  />
                )}
              </div>
            </MotionCard>

            {/* Panduan Pengisian */}
            <MotionCard
              immediate
              delay={0.1}
              hover={false}
              className="bg-surface-container-lowest border border-hairline rounded-xl p-5 flex flex-col gap-3"
            >
              <h2 className="text-[15px] font-bold text-ink">
                Tips Agar Cepat Diproses
              </h2>
              <ul className="flex flex-col gap-2.5 text-[13px] text-body">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    Pastikan foto tidak buram dan memperlihatkan bagian
                    fasilitas yang rusak secara jelas.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    Sebutkan posisi spesifik di dalam ruangan (misal: meja
                    depan, baris ke-3, atau dekat papan tulis).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    Cek laporan terbaru di bawah agar tidak mengirim laporan
                    duplikat untuk kendala yang sama.
                  </span>
                </li>
              </ul>
            </MotionCard>

            {/* Laporan Terbaru Anda */}
            <MotionCard
              immediate
              delay={0.15}
              hover={false}
              className="bg-surface-container-lowest border border-hairline rounded-xl p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-ink">
                  Laporan Terbaru Anda
                </h2>
                <Link
                  to="/mahasiswa/riwayat"
                  className="text-[12px] font-medium text-primary hover:underline inline-flex items-center gap-1"
                >
                  <span>Semua</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {myRecentReports.length === 0 ? (
                <p className="text-[13px] text-body">
                  Anda belum memiliki riwayat laporan.
                </p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {myRecentReports.map((item) => (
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
