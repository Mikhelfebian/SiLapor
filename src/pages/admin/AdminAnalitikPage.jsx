import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  ChevronDown,
  Download,
  Timer,
  CheckCircle2,
  Inbox,
  ThumbsUp,
  TrendingUp,
  AlertTriangle,
  X,
} from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import MotionCard from "../../components/MotionCard";
import { useApp } from "../../context/useApp";
import { downloadExcel } from "../../utils/excelExport";

const CATEGORY_COLORS = [
  "bg-primary",
  "bg-secondary",
  "bg-tertiary-container",
  "bg-surface-container-highest",
];

const DATA_SCOPE_OPTIONS = [
  { id: "all", label: "Semua Data Aktif" },
  { id: "active", label: "Tiket Aktif (Menunggu & Diproses)" },
  { id: "resolved", label: "Tiket Tuntas (Selesai)" },
  { id: "high", label: "Prioritas Urgensi Tinggi" },
];

export default function AdminAnalitikPage() {
  const { reports } = useApp();
  const navigate = useNavigate();
  const [dataScope, setDataScope] = useState("all");
  const [toast, setToast] = useState("");

  const scopedReports = useMemo(() => {
    if (dataScope === "active") {
      return reports.filter(
        (r) => r.status === "Menunggu" || r.status === "Diproses"
      );
    }
    if (dataScope === "resolved") {
      return reports.filter((r) => r.status === "Selesai");
    }
    if (dataScope === "high") {
      return reports.filter((r) => r.urgensi === "Tinggi");
    }
    return reports;
  }, [reports, dataScope]);

  const stats = useMemo(() => {
    const total = scopedReports.length;
    const selesai = scopedReports.filter((r) => r.status === "Selesai").length;
    const diproses = scopedReports.filter(
      (r) => r.status === "Diproses"
    ).length;
    const menunggu = scopedReports.filter(
      (r) => r.status === "Menunggu"
    ).length;
    const ditolak = scopedReports.filter((r) => r.status === "Ditolak").length;
    const aktif = menunggu + diproses;
    const validTotal = Math.max(total - ditolak, 1);
    const slaPct = total > 0 ? ((selesai / validTotal) * 100).toFixed(1) : "0.0";

    const catMap = new Map();
    const roomMap = new Map();

    scopedReports.forEach((r) => {
      catMap.set(r.kategori, (catMap.get(r.kategori) || 0) + 1);
      const roomName = r.lokasi.split("(")[0].trim();
      const existing = roomMap.get(roomName) || {
        room: roomName,
        loc: r.lokasi,
        count: 0,
        issues: new Set(),
        selesai: 0,
        diproses: 0,
        menunggu: 0,
        ditolak: 0,
      };
      existing.count += 1;
      existing.issues.add(r.kategori);
      if (r.status === "Selesai") existing.selesai += 1;
      if (r.status === "Diproses") existing.diproses += 1;
      if (r.status === "Menunggu") existing.menunggu += 1;
      if (r.status === "Ditolak") existing.ditolak += 1;
      roomMap.set(roomName, existing);
    });

    const categories = Array.from(catMap.entries())
      .map(([name, count], idx) => ({
        name,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      }))
      .sort((a, b) => b.count - a.count);

    const hotspots = Array.from(roomMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map((h, i) => ({
        rank: i + 1,
        room: h.room,
        loc: h.loc,
        total: `${h.count} Aduan`,
        issue: Array.from(h.issues).join(", "),
        status: `${h.selesai} Selesai • ${h.diproses} Diproses • ${h.menunggu} Menunggu`,
      }));

    const statusBars = [
      {
        label: "Menunggu",
        total: menunggu,
        height: total > 0 ? `${Math.max((menunggu / total) * 100, 14)}%` : "14%",
        barClass: "bg-badge-pending-text",
      },
      {
        label: "Diproses",
        total: diproses,
        height: total > 0 ? `${Math.max((diproses / total) * 100, 14)}%` : "14%",
        barClass: "bg-secondary",
      },
      {
        label: "Selesai",
        total: selesai,
        height: total > 0 ? `${Math.max((selesai / total) * 100, 14)}%` : "14%",
        barClass: "bg-primary",
      },
      {
        label: "Ditolak",
        total: ditolak,
        height: total > 0 ? `${Math.max((ditolak / total) * 100, 14)}%` : "14%",
        barClass: "bg-error",
      },
    ];

    return {
      total,
      selesai,
      aktif,
      menunggu,
      diproses,
      slaPct,
      categories,
      hotspots,
      statusBars,
    };
  }, [scopedReports]);

  const handleExportAnalytics = () => {
    const scopeLabel =
      DATA_SCOPE_OPTIONS.find((o) => o.id === dataScope)?.label || "Semua";

    downloadExcel("analitik-sarpras-silapor.xlsx", [
      {
        name: "Ringkasan KPI",
        headers: ["Metrik", "Nilai", "Filter Aktif"],
        rows: [
          ["Total Aduan", stats.total, scopeLabel],
          ["Menunggu Verifikasi", stats.menunggu, scopeLabel],
          ["Sedang Diproses", stats.diproses, scopeLabel],
          ["Tiket Selesai", stats.selesai, scopeLabel],
          ["Tingkat Penyelesaian", `${stats.slaPct}%`, scopeLabel],
        ],
      },
      {
        name: "Hotspot Ruangan",
        headers: [
          "Peringkat",
          "Ruangan",
          "Lokasi Lengkap",
          "Total Aduan",
          "Kategori Kendala",
          "Ringkasan Status",
        ],
        rows: stats.hotspots.map((h) => [
          `#${h.rank}`,
          h.room,
          h.loc,
          h.total,
          h.issue,
          h.status,
        ]),
      },
      {
        name: "Kategori Kendala",
        headers: ["Kategori", "Jumlah Tiket", "Persentase"],
        rows: stats.categories.map((c) => [c.name, c.count, `${c.pct}%`]),
      },
    ]);
    setToast("Ringkasan analitik berhasil diekspor (Excel .xlsx).");
    setTimeout(() => setToast(""), 3500);
  };

  const goToReportsWithFilter = (statusFilter) => {
    navigate("/admin/laporan", { state: { statusFilter } });
  };

  return (
    <AdminLayout breadcrumb="Analitik & Laporan">
      <div className="flex flex-col w-full pb-8">
        {toast && (
          <div className="mb-5 flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-badge-resolved-bg text-badge-resolved-text">
            <div className="flex items-center gap-2 text-[14px] font-medium">
              <CheckCircle2 className="w-5 h-5" />
              <span>{toast}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast("")}
              className="cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
              Laporan Kinerja Fasilitas • Real-Time State
            </span>
            <h1 className="text-[22px] font-bold text-ink tracking-tight mt-0.5">
              Analitik &amp; Laporan Sarpras
            </h1>
            <p className="text-[14px] text-body mt-0.5">
              Statistik performa penanganan keluhan fasilitas; klik kartu KPI
              untuk meninjau daftar tiketnya.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Calendar className="w-4 h-4 text-body absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Filter cakupan data analitik"
                value={dataScope}
                onChange={(e) => setDataScope(e.target.value)}
                className="h-[38px] pl-9 pr-8 bg-surface-container-lowest border border-hairline rounded-full text-[13px] font-medium text-ink hover:bg-surface-alt focus:outline-none focus:border-primary appearance-none cursor-pointer"
              >
                {DATA_SCOPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <button
              type="button"
              onClick={handleExportAnalytics}
              className="inline-flex items-center gap-2 h-[38px] px-4 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[14px] font-medium cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor Excel</span>
            </button>
          </div>
        </div>

        {/* Interactive KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <MotionCard
            as="button"
            type="button"
            immediate
            delay={0}
            onClick={() => goToReportsWithFilter("Menunggu")}
            className="text-left bg-surface-container-lowest p-5 rounded-xl border border-hairline hover:border-primary/40 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-body">
                Menunggu Verifikasi
              </span>
              <Timer className="w-4 h-4 text-primary" />
            </div>
            <div className="text-[32px] font-bold text-ink tracking-tight">
              {stats.menunggu} Tiket
            </div>
            <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-badge-pending-bg text-badge-pending-text text-[11px] font-medium">
              Klik untuk cek tiket
            </span>
          </MotionCard>

          <MotionCard
            as="button"
            type="button"
            immediate
            delay={0.05}
            onClick={() => goToReportsWithFilter("Selesai")}
            className="text-left bg-surface-container-lowest p-5 rounded-xl border border-hairline hover:border-primary/40 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-body">
                Tingkat Penyelesaian
              </span>
              <CheckCircle2 className="w-4 h-4 text-primary" />
            </div>
            <div className="text-[32px] font-bold text-ink tracking-tight">
              {stats.slaPct}%
            </div>
            <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-badge-resolved-bg text-badge-resolved-text text-[11px] font-medium">
              {stats.selesai} tiket tuntas
            </span>
          </MotionCard>

          <MotionCard
            as="button"
            type="button"
            immediate
            delay={0.1}
            onClick={() => goToReportsWithFilter("Semua")}
            className="text-left bg-surface-container-lowest p-5 rounded-xl border border-hairline hover:border-primary/40 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-body">
                Total Aduan
              </span>
              <Inbox className="w-4 h-4 text-primary" />
            </div>
            <div className="text-[32px] font-bold text-ink tracking-tight">
              {stats.total} Tiket
            </div>
            <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-badge-progress-bg text-badge-progress-text text-[11px] font-medium">
              {stats.selesai} Selesai • {stats.aktif} Aktif
            </span>
          </MotionCard>

          <MotionCard
            as="button"
            type="button"
            immediate
            delay={0.15}
            onClick={() => goToReportsWithFilter("Diproses")}
            className="text-left bg-surface-container-lowest p-5 rounded-xl border border-hairline hover:border-primary/40 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-body">
                Sedang Diproses
              </span>
              <ThumbsUp className="w-4 h-4 text-primary" />
            </div>
            <div className="text-[32px] font-bold text-ink tracking-tight">
              {stats.diproses} Tiket
            </div>
            <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-badge-resolved-bg text-badge-resolved-text text-[11px] font-medium">
              Dalam penanganan teknisi
            </span>
          </MotionCard>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          {/* Status Distribution Chart */}
          <MotionCard
            immediate
            hover={false}
            className="lg:col-span-7 bg-surface-container-lowest p-6 rounded-xl border border-hairline"
          >
            <h2 className="text-[16px] font-bold text-ink">
              Distribusi Status Tiket
            </h2>
            <p className="text-[12px] text-body mb-6">
              Klik kolom status untuk langsung memfilter daftar laporan masuk
            </p>

            <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 px-1 sm:px-2">
              {stats.statusBars.map((w) => (
                <button
                  key={w.label}
                  type="button"
                  onClick={() => goToReportsWithFilter(w.label)}
                  className="flex-1 flex flex-col items-center gap-2 h-full justify-end min-w-0 group cursor-pointer"
                >
                  <span className="text-[11px] sm:text-[12px] font-semibold text-body whitespace-nowrap group-hover:text-primary transition-colors">
                    {w.total} Tiket
                  </span>
                  <div
                    className="w-full max-w-[52px] rounded-lg overflow-hidden bg-surface-alt flex items-end transition-all duration-300 group-hover:opacity-90"
                    style={{ height: w.height }}
                  >
                    <div className={`w-full h-full ${w.barClass}`} />
                  </div>
                  <span className="text-[11px] sm:text-[13px] font-medium text-ink truncate max-w-full">
                    {w.label}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 p-3 rounded-lg bg-surface-alt flex items-center gap-2 text-[13px] text-body">
              <TrendingUp className="w-4 h-4 text-primary shrink-0" />
              <span>
                Terdapat <strong className="text-ink">{stats.aktif}</strong>{" "}
                tiket aktif pada filter saat ini yang memerlukan pemantauan.
              </span>
            </div>
          </MotionCard>

          {/* Category Breakdown */}
          <MotionCard
            immediate
            hover={false}
            className="lg:col-span-5 bg-surface-container-lowest p-6 rounded-xl border border-hairline flex flex-col justify-between"
          >
            <div>
              <h2 className="text-[16px] font-bold text-ink">
                Distribusi Berdasarkan Kategori
              </h2>
              <p className="text-[12px] text-body mb-5">
                Porsi keluhan dari {stats.total} tiket terpilih
              </p>

              {stats.categories.length === 0 ? (
                <p className="text-[13px] text-body py-6 text-center">
                  Belum ada data kategori pada filter ini.
                </p>
              ) : (
                <div className="flex flex-col gap-4">
                  {stats.categories.map((c) => (
                    <div key={c.name} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-[13px]">
                        <span className="font-medium text-ink">{c.name}</span>
                        <span className="font-semibold text-ink">
                          {c.pct}%{" "}
                          <span className="font-normal text-muted">
                            ({c.count})
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-alt overflow-hidden">
                        <div
                          className={`h-full rounded-full ${c.color}`}
                          style={{ width: `${c.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 p-3 rounded-lg bg-surface-alt flex items-center justify-between text-[13px]">
              <span className="font-medium text-ink">Total Tiket Selesai</span>
              <span className="font-bold text-primary">
                {stats.selesai} Masalah
              </span>
            </div>
          </MotionCard>
        </div>

        {/* Hotspot Table */}
        <MotionCard
          immediate
          hover={false}
          className="bg-surface-container-lowest p-6 rounded-xl border border-hairline"
        >
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="w-4 h-4 text-error" />
            <h2 className="text-[16px] font-bold text-ink">
              Ruangan Paling Sering Mengalami Kendala (Hotspot)
            </h2>
          </div>
          <p className="text-[12px] text-body mb-4">
            Lokasi yang memerlukan perhatian pemeliharaan berkala.
          </p>

          {stats.hotspots.length === 0 ? (
            <p className="text-[13px] text-body py-4 text-center">
              Tidak ada data ruangan pada filter ini.
            </p>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="flex flex-col gap-3 md:hidden">
                {stats.hotspots.map((h) => (
                  <div
                    key={h.room}
                    className="rounded-xl border border-hairline bg-surface-alt/50 p-3.5 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-ink">
                        #{h.rank} • {h.room}
                      </span>
                      <span className="text-[12px] font-bold text-primary">
                        {h.total}
                      </span>
                    </div>
                    <p className="text-[12px] text-body">{h.issue}</p>
                    <p className="text-[11px] text-muted">{h.status}</p>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-alt text-ink text-[12px] font-semibold">
                      <th className="py-3 px-4 rounded-l-lg">Peringkat</th>
                      <th className="py-3 px-4">Ruangan</th>
                      <th className="py-3 px-4">Total Aduan</th>
                      <th className="py-3 px-4">Kategori Kendala</th>
                      <th className="py-3 px-4 rounded-r-lg">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline text-[13px]">
                    {stats.hotspots.map((h) => (
                      <tr key={h.room} className="hover:bg-surface-alt/50">
                        <td className="py-3.5 px-4 font-bold text-ink">
                          #{h.rank}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-ink">{h.room}</div>
                          <div className="text-[11px] text-body">{h.loc}</div>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-ink">
                          {h.total}
                        </td>
                        <td className="py-3.5 px-4 text-body">{h.issue}</td>
                        <td className="py-3.5 px-4 text-body whitespace-nowrap">
                          {h.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </MotionCard>
      </div>
    </AdminLayout>
  );
}
