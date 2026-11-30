import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Plus,
  Clock,
  Check,
  Info,
  CheckCircle2,
  X,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Search,
  Trash2,
  Maximize2,
} from "lucide-react";
import MahasiswaLayout from "../components/MahasiswaLayout";
import MotionCard from "../components/MotionCard";
import PhotoLightboxModal from "../components/PhotoLightboxModal";
import { useApp } from "../context/useApp";
import { scrollTo } from "../lib/smoothScroll";

const BADGE_STYLES = {
  Menunggu: "bg-badge-pending-bg text-badge-pending-text",
  Diproses: "bg-badge-progress-bg text-badge-progress-text",
  Selesai: "bg-badge-resolved-bg text-badge-resolved-text",
  Ditolak: "bg-error-container text-on-error-container",
};

const URGENCY_BADGE = {
  Rendah: "bg-surface-alt text-body",
  Sedang: "bg-badge-pending-bg text-badge-pending-text",
  Tinggi: "bg-error-container text-error",
};

export default function RiwayatLaporanPage() {
  const { user, reports, cancelReport } = useApp();
  const location = useLocation();
  const [toast, setToast] = useState(location.state?.toast || "");
  const [infoToast, setInfoToast] = useState(location.state?.infoToast || "");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);

  const myReports = reports.filter((r) => r.nimPelapor === user.nim);
  const [selectedId, setSelectedId] = useState(
    location.state?.selectedId || myReports[0]?.id || null
  );
  const [prevLocationKey, setPrevLocationKey] = useState(location.key);
  const detailPanelRef = useRef(null);

  if (location.key !== prevLocationKey) {
    setPrevLocationKey(location.key);
    if (location.state?.selectedId) {
      setSelectedId(location.state.selectedId);
    }
    if (location.state?.toast) {
      setToast(location.state.toast);
    }
    if (location.state?.infoToast) {
      setInfoToast(location.state.infoToast);
    }
  }

  useEffect(() => {
    if (!confirmCancelId) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setConfirmCancelId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmCancelId]);

  const handleSelectReport = (id) => {
    setSelectedId(id);
    if (window.innerWidth < 1024 && detailPanelRef.current) {
      requestAnimationFrame(() => scrollTo(detailPanelRef.current));
    }
  };

  const filteredReports = myReports.filter((r) => {
    const matchStatus = filterStatus === "Semua" || r.status === filterStatus;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      r.id.toLowerCase().includes(q) ||
      r.lokasi.toLowerCase().includes(q) ||
      r.judul.toLowerCase().includes(q) ||
      r.kategori.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const activeReport =
    filteredReports.find((r) => r.id === selectedId) || filteredReports[0];

  const countByStatus = (st) =>
    st === "Semua"
      ? myReports.length
      : myReports.filter((r) => r.status === st).length;

  const handleConfirmWithdraw = async () => {
    if (!confirmCancelId) return;
    const res = await cancelReport(confirmCancelId);
    setConfirmCancelId(null);
    if (res.ok) {
      setInfoToast(res.message);
      setToast("");
    }
  };

  return (
    <MahasiswaLayout breadcrumb="Riwayat Laporan">
      <div className="max-w-[1200px] w-full flex flex-col gap-6">
        {/* Toast Notifikasi */}
        {toast && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-badge-resolved-bg text-badge-resolved-text">
            <div className="flex items-center gap-2 text-[14px] font-medium">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{toast}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast("")}
              className="cursor-pointer hover:opacity-75"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {infoToast && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-surface-alt border border-hairline text-ink">
            <div className="flex items-center gap-2 text-[14px] font-medium">
              <Info className="w-5 h-5 text-primary shrink-0" />
              <span>{infoToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setInfoToast("")}
              className="cursor-pointer hover:opacity-75"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-hairline">
          <div>
            <h1 className="text-[24px] md:text-[32px] font-bold text-ink tracking-tight">
              Riwayat Laporan Saya
            </h1>
            <p className="text-[14px] text-body mt-1">
              Pantau status penanganan dan tindak lanjut sarana prasarana yang
              telah Anda laporkan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            <Link
              to="/mahasiswa/lapor"
              className="h-[38px] px-4 rounded-full border border-hairline bg-surface-container-lowest hover:bg-surface-alt text-ink text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali</span>
            </Link>
            <Link
              to="/mahasiswa/lapor"
              className="h-[38px] px-4 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[14px] font-medium inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Laporan</span>
            </Link>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative w-full lg:max-w-xs">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode tiket, lokasi, atau judul..."
              className="w-full h-[38px] pl-9 pr-3 rounded-lg border border-hairline bg-surface-container-lowest text-[13px] text-ink placeholder:text-muted focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {["Semua", "Menunggu", "Diproses", "Selesai", "Ditolak"].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium shrink-0 transition-colors cursor-pointer ${
                    filterStatus === st
                      ? "bg-ink text-on-primary"
                      : "bg-surface-container-lowest border border-hairline text-body hover:text-ink hover:bg-surface-alt"
                  }`}
                >
                  {st} ({countByStatus(st)})
                </button>
              )
            )}
          </div>
        </div>

        {/* 2-Column Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: List */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {filteredReports.length === 0 ? (
              <div className="p-6 rounded-xl border border-hairline text-center text-[14px] text-body">
                {search.trim()
                  ? "Tidak ada laporan yang cocok dengan pencarian Anda."
                  : `Belum ada laporan dengan status "${filterStatus}".`}
              </div>
            ) : (
              filteredReports.map((item, idx) => {
                const isSelected = activeReport?.id === item.id;
                return (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: idx * 0.04 }}
                    whileHover={{ y: -2 }}
                    onClick={() => handleSelectReport(item.id)}
                    className={`p-4 rounded-xl cursor-pointer transition-all ${
                      isSelected
                        ? "bg-surface-alt/70 border-2 border-primary shadow-sm"
                        : "bg-surface-container-lowest border border-hairline hover:bg-surface-alt/40 hover:shadow-sm"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[12px] font-semibold text-ink">
                          #{item.id}
                        </span>
                        <span className="text-muted text-[12px]">•</span>
                        <span className="text-[12px] text-body truncate">
                          {item.lokasi}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                          BADGE_STYLES[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <h2 className="text-[15px] font-bold text-ink truncate mb-1">
                      {item.judul}
                    </h2>
                    <p className="text-[12px] text-body line-clamp-1 mb-2">
                      {item.deskripsi}
                    </p>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{item.tanggal}</span>
                      </div>
                      {item.urgensi === "Tinggi" && (
                        <span className="inline-flex items-center gap-1 text-error font-semibold">
                          <AlertTriangle className="w-3 h-3" />
                          Urgensi Tinggi
                        </span>
                      )}
                    </div>
                  </motion.article>
                );
              })
            )}
          </div>

          {/* Right Column: Detail Panel */}
          {activeReport && (
            <div ref={detailPanelRef} className="lg:col-span-7 scroll-mt-20">
              <MotionCard
                key={activeReport.id}
                as="section"
                immediate
                hover={false}
                className="bg-surface-container-lowest border border-hairline rounded-xl p-5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-hairline">
                  <div>
                    <span className="text-[12px] font-mono font-semibold text-primary uppercase tracking-wider">
                      TIKET #{activeReport.id}
                    </span>
                    <h2 className="text-[20px] font-bold text-ink mt-0.5">
                      {activeReport.judul}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-3 py-1 rounded-full text-[12px] font-medium ${
                        BADGE_STYLES[activeReport.status]
                      }`}
                    >
                      {activeReport.status}
                    </span>
                  </div>
                </div>

                {/* Status Stepper atau Kotak Penolakan */}
                {activeReport.status === "Ditolak" ? (
                  <div className="my-6 p-4 rounded-lg bg-error-container/60 border border-error/20 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-error shrink-0 mt-0.5" />
                    <div className="text-[13px] text-on-error-container">
                      <p className="font-bold mb-1">Alasan Penolakan Admin:</p>
                      <p>{activeReport.alasanPenolakan}</p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-surface-alt rounded-lg p-5 my-6">
                    <div className="relative flex items-center justify-between w-full">
                      {/* Line 1-2 */}
                      <div
                        className={`absolute left-[16.66%] right-[50%] top-4 h-0.5 z-0 ${
                          activeReport.status === "Diproses" ||
                          activeReport.status === "Selesai"
                            ? "bg-primary"
                            : "bg-hairline"
                        }`}
                      />
                      {/* Line 2-3 */}
                      <div
                        className={`absolute left-[50%] right-[16.66%] top-4 h-0.5 z-0 ${
                          activeReport.status === "Selesai"
                            ? "bg-primary"
                            : "bg-hairline"
                        }`}
                      />

                      {/* Step 1: Menunggu */}
                      <div className="flex flex-col items-center relative z-10 w-1/3 text-center">
                        <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center mb-1.5">
                          <Check className="w-4 h-4" />
                        </div>
                        <span className="text-[12px] font-medium text-ink">
                          Menunggu
                        </span>
                      </div>

                      {/* Step 2: Diproses */}
                      <div className="flex flex-col items-center relative z-10 w-1/3 text-center">
                        {activeReport.status === "Selesai" ? (
                          <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center mb-1.5">
                            <Check className="w-4 h-4" />
                          </div>
                        ) : activeReport.status === "Diproses" ? (
                          <div className="w-8 h-8 rounded-full bg-surface-container-lowest border-2 border-primary flex items-center justify-center mb-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-surface-container-lowest border border-muted text-muted flex items-center justify-center text-[12px] mb-1.5">
                            2
                          </div>
                        )}
                        <span
                          className={`text-[12px] ${
                            activeReport.status === "Diproses"
                              ? "font-bold text-primary"
                              : activeReport.status === "Selesai"
                              ? "font-medium text-ink"
                              : "text-muted"
                          }`}
                        >
                          Diproses
                        </span>
                      </div>

                      {/* Step 3: Selesai */}
                      <div className="flex flex-col items-center relative z-10 w-1/3 text-center">
                        {activeReport.status === "Selesai" ? (
                          <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center mb-1.5">
                            <Check className="w-4 h-4" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-surface-container-lowest border border-muted text-muted flex items-center justify-center text-[12px] mb-1.5">
                            3
                          </div>
                        )}
                        <span
                          className={`text-[12px] ${
                            activeReport.status === "Selesai"
                              ? "font-bold text-primary"
                              : "text-muted"
                          }`}
                        >
                          Selesai
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Metadata Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg bg-surface-alt/70 border border-hairline mb-6 text-[13px]">
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-muted font-medium">
                      Lokasi Ruangan
                    </span>
                    <span className="font-medium text-ink">
                      {activeReport.lokasi}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-muted font-medium">
                      Kategori Kerusakan
                    </span>
                    <span className="font-medium text-ink">
                      {activeReport.kategori}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-muted font-medium">
                      Tanggal Pelaporan
                    </span>
                    <span className="font-medium text-ink">
                      {activeReport.tanggal}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-muted font-medium">
                      Teknisi / Penanganan
                    </span>
                    <span className="font-medium text-ink">
                      {activeReport.teknisi}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-muted font-medium">
                      Tingkat Urgensi
                    </span>
                    <span
                      className={`inline-flex mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        URGENCY_BADGE[activeReport.urgensi || "Sedang"]
                      }`}
                    >
                      {activeReport.urgensi || "Sedang"}
                    </span>
                  </div>
                </div>

                {/* Deskripsi */}
                <div className="mb-6">
                  <h3 className="text-[12px] font-semibold text-ink uppercase tracking-wider mb-1.5">
                    Deskripsi Kendala
                  </h3>
                  <p className="text-[14px] text-body leading-relaxed">
                    {activeReport.deskripsi}
                  </p>
                </div>

                {/* Foto Bukti dengan Klik Zoom */}
                {activeReport.fotoUrl && (
                  <div className="mb-6">
                    <h3 className="text-[12px] font-semibold text-ink uppercase tracking-wider mb-2">
                      Foto Bukti Kerusakan
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewPhoto({
                          url: activeReport.fotoUrl,
                          name: activeReport.fotoNama,
                        })
                      }
                      className="group relative block w-full max-w-sm overflow-hidden rounded-lg border border-hairline cursor-pointer"
                    >
                      <img
                        src={activeReport.fotoUrl}
                        alt={activeReport.fotoNama}
                        className="w-full h-44 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                      <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                        <Maximize2 className="w-3 h-3" />
                        Perbesar
                      </span>
                    </button>
                  </div>
                )}

                <div className="bg-surface-alt border-l-4 border-primary p-4 rounded-r-lg flex items-start gap-3 text-[12px] text-body">
                  <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    Status laporan akan diperbarui secara otomatis saat admin
                    melakukan verifikasi atau menyelesaikan perbaikan.
                  </span>
                </div>

                {activeReport.status === "Menunggu" && (
                  <div className="mt-5 pt-4 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-[12px] text-body">
                      Laporan belum diverifikasi admin dan masih dapat ditarik.
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmCancelId(activeReport.id)}
                      className="h-[36px] px-4 rounded-lg border border-error text-error hover:bg-error-container/30 text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Batalkan Laporan</span>
                    </button>
                  </div>
                )}
              </MotionCard>
            </div>
          )}
        </div>
      </div>

      {/* Modal Perbesar Foto */}
      <PhotoLightboxModal
        photo={previewPhoto}
        onClose={() => setPreviewPhoto(null)}
      />

      {/* Modal Konfirmasi Batalkan Laporan */}
      <AnimatePresence>
        {confirmCancelId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmCancelId(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface-container-lowest border border-hairline rounded-2xl max-w-sm w-full p-6 flex flex-col gap-4 shadow-xl"
            >
              <h3 className="text-[18px] font-bold text-ink">
                Batalkan Laporan #{confirmCancelId}?
              </h3>
              <p className="text-[14px] text-body">
                Laporan yang dibatalkan akan dihapus dari daftar antrean
                verifikasi admin.
              </p>
              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmCancelId(null)}
                  className="h-[38px] px-4 rounded-full border border-hairline text-[13px] font-medium text-ink hover:bg-surface-alt cursor-pointer"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={handleConfirmWithdraw}
                  className="h-[38px] px-4 rounded-lg bg-error text-on-primary text-[13px] font-medium hover:opacity-90 cursor-pointer"
                >
                  Ya, Batalkan
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MahasiswaLayout>
  );
}
