import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Search,
  Download,
  RefreshCw,
  ClipboardList,
  Eye,
  X,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Ban,
  Info,
  Wrench,
  Maximize2,
} from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import MotionCard from "../../components/MotionCard";
import PhotoLightboxModal from "../../components/PhotoLightboxModal";
import { useApp } from "../../context/useApp";
import { scrollTo } from "../../lib/smoothScroll";
import { downloadExcel } from "../../utils/excelExport";

const BADGE_MAP = {
  Menunggu: "bg-badge-pending-bg text-badge-pending-text",
  Diproses: "bg-badge-progress-bg text-badge-progress-text",
  Selesai: "bg-badge-resolved-bg text-badge-resolved-text",
  Ditolak: "bg-error-container text-on-error-container",
};

export default function AdminLaporanPage() {
  const { reports, settings, updateReportStatus } = useApp();
  const location = useLocation();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(
    location.state?.statusFilter || "Semua"
  );
  const [selectedId, setSelectedId] = useState(
    location.state?.selectedId || reports[0]?.id || null
  );
  const [prevLocationKey, setPrevLocationKey] = useState(location.key);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [teknisiInput, setTeknisiInput] = useState("Tim Teknisi Sarpras");
  const [showUpdateBox, setShowUpdateBox] = useState(false);
  const [nextStatus, setNextStatus] = useState("Selesai");
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [toast, setToast] = useState("");
  const detailPanelRef = useRef(null);

  if (location.key !== prevLocationKey) {
    setPrevLocationKey(location.key);
    if (location.state?.statusFilter) {
      setStatusFilter(location.state.statusFilter);
    }
    if (location.state?.selectedId) {
      setSelectedId(location.state.selectedId);
    }
  }

  const filtered = reports.filter((item) => {
    const matchStatus =
      statusFilter === "Semua" || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.id.toLowerCase().includes(q) ||
      item.lokasi.toLowerCase().includes(q) ||
      item.pelapor.toLowerCase().includes(q) ||
      item.judul.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const activeReport =
    filtered.find((r) => r.id === selectedId) || filtered[0] || null;

  const countBy = (st) =>
    st === "Semua"
      ? reports.length
      : reports.filter((r) => r.status === st).length;

  const triggerToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  const handleSelectReport = (id) => {
    setSelectedId(id);
    setShowRejectBox(false);
    setShowUpdateBox(false);
    setRejectReason("");
    if (window.innerWidth < 1280 && detailPanelRef.current) {
      requestAnimationFrame(() => scrollTo(detailPanelRef.current));
    }
  };

  const handleAccept = async () => {
    if (!activeReport) return;
    await updateReportStatus(activeReport.id, "Diproses", {
      teknisi: teknisiInput.trim() || "Tim Teknisi Sarpras",
    });
    setShowRejectBox(false);
    setRejectReason("");
    triggerToast(`Laporan #${activeReport.id} diterima, status Diproses.`);
  };

  const handleConfirmReject = async () => {
    if (!activeReport) return;
    if (settings.requireRejectReason && !rejectReason.trim()) return;
    await updateReportStatus(activeReport.id, "Ditolak", {
      alasanPenolakan:
        rejectReason.trim() || "Laporan ditolak oleh admin sarpras.",
      teknisi: "-",
    });
    setShowRejectBox(false);
    setRejectReason("");
    triggerToast(`Laporan #${activeReport.id} berhasil ditolak.`);
  };

  const handleSaveStatusUpdate = async () => {
    if (!activeReport) return;
    if (nextStatus === "Selesai") {
      await updateReportStatus(activeReport.id, "Selesai");
      triggerToast(
        "Status laporan berhasil diperbarui. Mahasiswa dapat melihat status terbaru melalui Riwayat Laporan."
      );
    } else {
      await updateReportStatus(activeReport.id, "Diproses");
      triggerToast(`Status laporan #${activeReport.id} tetap Diproses.`);
    }
    setShowUpdateBox(false);
  };

  const handleExportExcel = () => {
    const headers = [
      "Kode Tiket",
      "Tanggal",
      "Pelapor",
      "NIM/ID",
      "Lokasi",
      "Kategori",
      "Judul",
      "Status",
      "Teknisi",
      "Alasan Penolakan",
    ];
    const rows = filtered.map((r) => [
      `#${r.id}`,
      r.tanggal,
      r.pelapor,
      r.nimPelapor,
      r.lokasi,
      r.kategori,
      r.judul,
      r.status,
      r.teknisi,
      r.alasanPenolakan,
    ]);
    downloadExcel("rekap-laporan-silapor.xlsx", [
      { name: "Daftar Laporan", headers, rows },
    ]);
    triggerToast("Rekap laporan berhasil diunduh (Excel .xlsx).");
  };

  const rejectDisabled = settings.requireRejectReason && !rejectReason.trim();

  return (
    <AdminLayout breadcrumb="Daftar Laporan Masuk">
      <div className="flex flex-col w-full pb-8">
        {/* Toast */}
        {toast && (
          <div className="mb-5 flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-badge-resolved-bg text-badge-resolved-text">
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

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-[22px] font-bold text-ink tracking-tight">
              Daftar Laporan Masuk
            </h1>
            <p className="text-[14px] text-body mt-1">
              Kelola, verifikasi, dan tindak lanjuti laporan kerusakan fasilitas
              kampus.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-2 px-4 h-[38px] rounded-full bg-surface-container-lowest text-ink border border-hairline hover:bg-surface-alt transition-colors text-[13px] font-medium cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor Excel</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("Semua");
              }}
              title="Reset Filter"
              className="w-[38px] h-[38px] rounded-full bg-surface-container-lowest text-ink border border-hairline hover:bg-surface-alt transition-colors flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stat Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <MotionCard
            immediate
            delay={0}
            className="p-4 rounded-xl bg-surface-container-lowest border border-hairline"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-body uppercase tracking-wider">
                Total Laporan
              </span>
              <ClipboardList className="w-4 h-4 text-muted" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[22px] font-bold text-ink leading-none">
                {countBy("Semua")}
              </span>
              <span className="text-[12px] text-body">Tercatat</span>
            </div>
          </MotionCard>

          <MotionCard
            immediate
            delay={0.05}
            className="p-4 rounded-xl bg-surface-container-lowest border border-hairline"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-body uppercase tracking-wider">
                Menunggu
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-badge-pending-bg text-badge-pending-text font-medium">
                Verifikasi
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[22px] font-bold text-badge-pending-text leading-none">
                {countBy("Menunggu")}
              </span>
              <span className="text-[12px] text-body">Perlu dicek</span>
            </div>
          </MotionCard>

          <MotionCard
            immediate
            delay={0.1}
            className="p-4 rounded-xl bg-surface-container-lowest border border-hairline"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-body uppercase tracking-wider">
                Diproses
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-badge-progress-bg text-badge-progress-text font-medium">
                Pengerjaan
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[22px] font-bold text-ink leading-none">
                {countBy("Diproses")}
              </span>
              <span className="text-[12px] text-body">Ditangani</span>
            </div>
          </MotionCard>

          <MotionCard
            immediate
            delay={0.15}
            className="p-4 rounded-xl bg-surface-container-lowest border border-hairline"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-body uppercase tracking-wider">
                Selesai
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-badge-resolved-bg text-badge-resolved-text font-medium">
                Tuntas
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[22px] font-bold text-badge-resolved-text leading-none">
                {countBy("Selesai")}
              </span>
              <span className="text-[12px] text-body">Terselesaikan</span>
            </div>
          </MotionCard>
        </div>

        {/* Search & Filter Bar */}
        <div className="p-4 bg-surface-container-lowest border border-hairline rounded-xl mb-6 flex flex-col xl:flex-row gap-3 justify-between xl:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode tiket, pelapor, atau ruangan..."
              className="w-full h-[38px] pl-9 pr-3 rounded-lg border border-hairline bg-surface-container-lowest text-ink text-[14px] placeholder:text-muted focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {["Semua", "Menunggu", "Diproses", "Selesai", "Ditolak"].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 h-[34px] rounded-full text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                    statusFilter === st
                      ? "bg-ink text-surface-container-lowest border border-ink"
                      : "bg-surface-container-lowest text-body border border-hairline hover:bg-surface-alt"
                  }`}
                >
                  <span>{st}</span>
                  <span className="opacity-80">{countBy(st)}</span>
                </button>
              )
            )}
          </div>
        </div>

        {/* 2-Column Workspace */}
        <div className="flex flex-col xl:flex-row gap-6 items-start">
          {/* Left: Mobile Card List + Desktop Table */}
          <div className="flex-1 w-full flex flex-col gap-3 md:bg-surface-container-lowest md:border md:border-hairline md:rounded-xl md:overflow-hidden md:gap-0">
            {/* Mobile Card View */}
            <div className="flex flex-col gap-3 md:hidden">
              {filtered.length === 0 ? (
                <div className="p-6 rounded-xl bg-surface-container-lowest border border-hairline text-center text-body text-[14px]">
                  Tidak ada laporan yang cocok dengan filter.
                </div>
              ) : (
                filtered.map((item) => {
                  const isSelected = activeReport?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectReport(item.id)}
                      className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-surface-alt/80 border-2 border-primary"
                          : "bg-surface-container-lowest border-hairline"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[12px] font-semibold text-primary">
                          #{item.id}
                        </span>
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            BADGE_MAP[item.status]
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <div className="text-[14px] font-bold text-ink leading-snug">
                        {item.lokasi.split("(")[0].trim()}
                      </div>
                      <div className="text-[12px] text-body mt-0.5">
                        {item.kategori}
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-hairline flex items-center justify-between gap-2 text-[12px]">
                        <span className="text-body truncate">
                          {item.pelapor}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-primary shrink-0">
                          <Eye className="w-3.5 h-3.5" />
                          Detail
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-alt border-b border-hairline text-muted uppercase text-[11px] tracking-wider">
                    <th className="py-3.5 px-4 font-semibold">Kode</th>
                    <th className="py-3.5 px-4 font-semibold">Pelapor</th>
                    <th className="py-3.5 px-4 font-semibold">
                      Lokasi &amp; Kategori
                    </th>
                    <th className="py-3.5 px-4 font-semibold">Status</th>
                    <th className="py-3.5 px-4 font-semibold text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-[13px] text-ink">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-body text-[14px]"
                      >
                        Tidak ada laporan yang cocok dengan filter.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => {
                      const isSelected = activeReport?.id === item.id;
                      return (
                        <tr
                          key={item.id}
                          onClick={() => handleSelectReport(item.id)}
                          className={`cursor-pointer transition-colors border-l-4 ${
                            isSelected
                              ? "bg-surface-alt/70 border-l-primary"
                              : "hover:bg-surface-alt/50 border-l-transparent"
                          }`}
                        >
                          <td className="py-3.5 px-4 whitespace-nowrap font-mono font-semibold text-primary">
                            #{item.id}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-ink leading-snug">
                              {item.pelapor}
                            </div>
                            <div className="text-[11px] text-body">
                              {item.nimPelapor}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-ink">
                              {item.lokasi.split("(")[0].trim()}
                            </div>
                            <div className="text-[12px] text-body">
                              {item.kategori}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                                BADGE_MAP[item.status]
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border text-[12px] transition-colors cursor-pointer ${
                                isSelected
                                  ? "border-primary text-primary"
                                  : "border-hairline text-body hover:border-ink hover:text-ink"
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Detail</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Detail & Verification Panel */}
          {activeReport && (
            <div
              ref={detailPanelRef}
              className="w-full xl:w-[420px] shrink-0 scroll-mt-20"
            >
              <MotionCard
                key={activeReport.id}
                immediate
                hover={false}
                className="w-full bg-surface-container-lowest border border-hairline rounded-xl flex flex-col"
              >
              <div className="p-4 border-b border-hairline flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-[16px] font-bold text-ink">
                    Detail Laporan #{activeReport.id}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      BADGE_MAP[activeReport.status]
                    }`}
                  >
                    {activeReport.status}
                  </span>
                </div>
              </div>

              <div className="p-4 flex flex-col gap-4">
                {/* Reporter Info */}
                <div className="flex items-start gap-3 p-3.5 rounded-lg bg-surface-alt border border-hairline">
                  <div className="w-10 h-10 rounded-full bg-ink text-surface-container-lowest flex items-center justify-center text-[13px] font-bold shrink-0">
                    {activeReport.pelapor
                      .split(" ")
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold text-ink truncate">
                      {activeReport.pelapor}
                    </div>
                    <div className="text-[12px] text-body">
                      {activeReport.nimPelapor}
                    </div>
                    <div className="flex items-center gap-1 mt-1 text-[11px] text-muted">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{activeReport.tanggal}</span>
                    </div>
                  </div>
                </div>

                {/* Location & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-lg border border-hairline">
                    <span className="text-[11px] text-body block mb-1">
                      Lokasi Fasilitas
                    </span>
                    <span className="text-[13px] font-semibold text-ink block leading-snug">
                      {activeReport.lokasi}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg border border-hairline">
                    <span className="text-[11px] text-body block mb-1">
                      Kategori Masalah
                    </span>
                    <span className="text-[13px] font-semibold text-ink block leading-snug">
                      {activeReport.kategori}
                    </span>
                  </div>
                </div>

                {/* Urgency */}
                {activeReport.urgensi === "Tinggi" && (
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-error-container/50 border border-error/20 text-[12px] text-error">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Tingkat Urgensi</span>
                    </div>
                    <span className="font-bold">Tinggi</span>
                  </div>
                )}

                {/* Description */}
                <div>
                  <span className="text-[11px] text-body font-semibold uppercase tracking-wider block mb-1.5">
                    Deskripsi Kerusakan
                  </span>
                  <div className="p-3.5 rounded-lg border border-hairline text-[13px] text-ink leading-relaxed">
                    {activeReport.deskripsi}
                  </div>
                </div>

                {/* Photo Evidence */}
                {activeReport.fotoUrl && (
                  <div>
                    <span className="text-[11px] text-body font-semibold uppercase tracking-wider block mb-1.5">
                      Foto Bukti Kerusakan
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewPhoto({
                          url: activeReport.fotoUrl,
                          name: activeReport.fotoNama,
                        })
                      }
                      className="group relative block w-full overflow-hidden rounded-lg border border-hairline cursor-pointer"
                    >
                      <img
                        src={activeReport.fotoUrl}
                        alt={activeReport.fotoNama}
                        className="w-full h-40 object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                      <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                        <Maximize2 className="w-3 h-3" />
                        Perbesar
                      </span>
                    </button>
                  </div>
                )}

                <div className="border-t border-hairline" />

                {/* Admin Actions per Flowchart Hal. 7 */}
                {activeReport.status === "Menunggu" && (
                  <div className="flex flex-col gap-3">
                    <span className="text-[13px] font-semibold text-ink">
                      Tindakan Verifikasi Admin
                    </span>
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="teknisiInput"
                        className="text-[11px] text-body font-medium"
                      >
                        Penugasan Teknisi (Saat Diterima)
                      </label>
                      <input
                        id="teknisiInput"
                        type="text"
                        value={teknisiInput}
                        onChange={(e) => setTeknisiInput(e.target.value)}
                        className="w-full h-[36px] px-3 rounded-lg border border-hairline bg-surface-container-lowest text-[13px] text-ink focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleAccept}
                        className="h-[38px] px-3 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[13px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Terima &amp; Proses</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRejectBox(!showRejectBox)}
                        className="h-[38px] px-3 rounded-lg border border-error text-error hover:bg-error-container/30 text-[13px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Ban className="w-4 h-4" />
                        <span>Tolak Laporan</span>
                      </button>
                    </div>

                    {showRejectBox && (
                      <div className="flex flex-col gap-2 p-3 rounded-lg border border-error/30 bg-error-container/25">
                        <label className="text-[12px] font-semibold text-error">
                          Alasan Penolakan{" "}
                          {settings.requireRejectReason
                            ? "(Wajib diisi)"
                            : "(Opsional)"}
                        </label>
                        <textarea
                          rows={2}
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Jelaskan alasan penolakan secara jelas..."
                          className="w-full p-2.5 rounded-lg border border-hairline bg-surface-container-lowest text-[13px] text-ink focus:outline-none focus:border-error"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowRejectBox(false);
                              setRejectReason("");
                            }}
                            className="px-3 h-[30px] rounded-lg text-[12px] text-body hover:bg-surface-alt cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={rejectDisabled}
                            onClick={handleConfirmReject}
                            className="px-3 h-[30px] rounded-lg bg-error text-on-error text-[12px] font-semibold disabled:opacity-50 cursor-pointer"
                          >
                            Kirim Penolakan
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Admin Actions per Flowchart Hal. 8 */}
                {activeReport.status === "Diproses" && (
                  <div className="flex flex-col gap-3">
                    <span className="text-[13px] font-semibold text-ink">
                      Pembaruan Status Penanganan
                    </span>

                    {!showUpdateBox ? (
                      <button
                        type="button"
                        onClick={() => {
                          setNextStatus("Selesai");
                          setShowUpdateBox(true);
                        }}
                        className="w-full h-[40px] px-4 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[14px] font-medium flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Wrench className="w-4 h-4" />
                        <span>Perbarui Status Laporan</span>
                      </button>
                    ) : (
                      <div className="flex flex-col gap-3 p-3.5 rounded-lg bg-surface-alt border border-hairline">
                        <label
                          htmlFor="statusSelect"
                          className="text-[12px] font-semibold text-ink"
                        >
                          Apakah penanganan sudah selesai?
                        </label>
                        <select
                          id="statusSelect"
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value)}
                          className="w-full h-[38px] px-3 rounded-lg border border-hairline bg-surface-container-lowest text-[13px] text-ink focus:outline-none focus:border-primary"
                        >
                          <option value="Selesai">
                            Ya, Penanganan Selesai (Selesai)
                          </option>
                          <option value="Diproses">
                            Belum, Masih dalam Pengerjaan (Tetap Diproses)
                          </option>
                        </select>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowUpdateBox(false)}
                            className="h-[34px] px-3.5 rounded-full border border-hairline bg-surface-container-lowest text-[12px] font-medium text-ink hover:bg-surface-alt cursor-pointer"
                          >
                            Batalkan
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveStatusUpdate}
                            className="h-[34px] px-4 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[12px] font-medium cursor-pointer"
                          >
                            Simpan
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {(activeReport.status === "Selesai" ||
                  activeReport.status === "Ditolak") && (
                  <div className="p-3.5 rounded-lg bg-surface-alt border border-hairline flex items-start gap-2.5 text-[12px] text-body">
                    <Info className="w-4 h-4 text-muted shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-ink">
                        Laporan sudah berstatus {activeReport.status}, tidak ada
                        tindakan lanjutan.
                      </p>
                      {activeReport.alasanPenolakan && (
                        <p className="mt-1 text-error">
                          Alasan ditolak: {activeReport.alasanPenolakan}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
              </MotionCard>
            </div>
          )}
        </div>
      </div>

      <PhotoLightboxModal
        photo={previewPhoto}
        onClose={() => setPreviewPhoto(null)}
      />
    </AdminLayout>
  );
}
