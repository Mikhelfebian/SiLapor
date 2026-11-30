import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Download,
  Plus,
  Package,
  CheckCircle2,
  Wrench,
  AlertTriangle,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import MotionCard from "../../components/MotionCard";
import { useApp } from "../../context/useApp";
import { downloadExcel } from "../../utils/excelExport";

const COND_BADGE = {
  Baik: "bg-badge-resolved-bg text-badge-resolved-text",
  Perbaikan: "bg-badge-pending-bg text-badge-pending-text",
  Rusak: "bg-error-container text-error",
};

function generateNextAssetCode(prefix, assets) {
  const regex = new RegExp(`^AST-${prefix}-(\\d+)$`, "i");
  const maxNum = assets.reduce((max, asset) => {
    const match = asset.code.match(regex);
    if (!match) return max;
    const num = Number.parseInt(match[1], 10);
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 0);

  const next = String(maxNum + 1).padStart(3, "0");
  return `AST-${prefix}-${next}`;
}

export default function AdminInventarisPage() {
  const { assets, assetTypes, roomOptions, addAsset, updateAssetCondition } =
    useApp();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [showAddModal, setShowAddModal] = useState(false);
  const [assetType, setAssetType] = useState(assetTypes[0]?.label || "");
  const [formCode, setFormCode] = useState("");
  const [formName, setFormName] = useState("");
  const [selectedRoom, setSelectedRoom] = useState(roomOptions[0] || "");
  const [customRoom, setCustomRoom] = useState("");
  const [formCondition, setFormCondition] = useState("Baik");
  const [assetError, setAssetError] = useState("");
  const [toast, setToast] = useState("");

  const filtered = assets.filter((a) => {
    const matchStatus =
      statusFilter === "Semua" || a.condition === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      a.code.toLowerCase().includes(q) ||
      a.name.toLowerCase().includes(q) ||
      a.room.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const totalAssets = assets.length;
  const goodCount = assets.filter((a) => a.condition === "Baik").length;
  const repairCount = assets.filter((a) => a.condition === "Perbaikan").length;
  const brokenCount = assets.filter((a) => a.condition === "Rusak").length;
  const goodPct =
    totalAssets > 0 ? ((goodCount / totalAssets) * 100).toFixed(1) : "0.0";

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const openAddModal = () => {
    const initialType = assetTypes[0];
    setAssetType(initialType?.label || "");
    setFormCode(
      initialType ? generateNextAssetCode(initialType.prefix, assets) : ""
    );
    setFormName("");
    setSelectedRoom(roomOptions[0] || "__custom__");
    setCustomRoom("");
    setFormCondition("Baik");
    setAssetError("");
    setShowAddModal(true);
  };

  const handleTypeChange = (nextLabel) => {
    setAssetType(nextLabel);
    const matched = assetTypes.find((t) => t.label === nextLabel);
    if (matched) {
      setFormCode(generateNextAssetCode(matched.prefix, assets));
    }
  };

  const handleDownloadExcel = () => {
    const headers = [
      "Kode Aset",
      "Nama Fasilitas",
      "Lokasi Ruangan",
      "Kondisi",
      "Riwayat Laporan",
      "Inspeksi Terakhir",
    ];
    const rows = filtered.map((a) => [
      a.code,
      a.name,
      a.room,
      a.condition,
      a.report,
      a.inspected,
    ]);
    downloadExcel("inventaris-fasilitas-silapor.xlsx", [
      { name: "Inventaris Fasilitas", headers, rows },
    ]);
    showToast("Data inventaris berhasil diunduh (Excel .xlsx).");
  };

  const handleCreateAsset = async (e) => {
    e.preventDefault();
    const resolvedRoom =
      selectedRoom === "__custom__" ? customRoom.trim() : selectedRoom;
    if (!formCode.trim() || !formName.trim() || !resolvedRoom) {
      setAssetError("Harap lengkapi kode aset, nama fasilitas, dan lokasi.");
      return;
    }

    const res = await addAsset({
      code: formCode,
      name: formName,
      room: resolvedRoom,
      condition: formCondition,
    });
    if (!res.ok) {
      setAssetError(res.message);
      return;
    }

    setAssetError("");
    setShowAddModal(false);
    showToast(`Aset ${res.asset.code} berhasil ditambahkan.`);
  };

  return (
    <AdminLayout breadcrumb="Inventaris Fasilitas">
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
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <div className="text-[11px] font-semibold text-primary uppercase tracking-wider mb-1">
              Manajemen Sarana Prasarana
            </div>
            <h1 className="text-[22px] font-bold text-ink tracking-tight">
              Inventaris Fasilitas Kampus
            </h1>
            <p className="text-[14px] text-body mt-0.5">
              Kelola aset sarana dan prasarana perkuliahan; kondisi aset juga
              tersinkron otomatis dengan status tiket laporan.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleDownloadExcel}
              className="inline-flex items-center gap-2 h-[38px] px-4 rounded-full bg-surface-container-lowest text-ink border border-hairline hover:bg-surface-alt text-[13px] font-medium cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Excel</span>
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 h-[38px] px-4 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[14px] font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Aset</span>
            </button>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <MotionCard
            immediate
            delay={0}
            className="bg-surface-container-lowest rounded-xl p-4 border border-hairline"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                Total Aset
              </span>
              <Package className="w-4 h-4 text-muted" />
            </div>
            <div className="text-[22px] font-bold text-ink">{totalAssets}</div>
            <span className="text-[12px] text-body">Unit terdaftar</span>
          </MotionCard>

          <MotionCard
            immediate
            delay={0.05}
            className="bg-surface-container-lowest rounded-xl p-4 border border-hairline"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                Kondisi Baik
              </span>
              <CheckCircle2 className="w-4 h-4 text-badge-resolved-text" />
            </div>
            <div className="text-[22px] font-bold text-ink">{goodCount}</div>
            <span className="text-[12px] text-badge-resolved-text font-medium">
              {goodPct}% siap pakai
            </span>
          </MotionCard>

          <MotionCard
            immediate
            delay={0.1}
            className="bg-surface-container-lowest rounded-xl p-4 border border-hairline"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                Perbaikan
              </span>
              <Wrench className="w-4 h-4 text-badge-pending-text" />
            </div>
            <div className="text-[22px] font-bold text-ink">{repairCount}</div>
            <span className="text-[12px] text-badge-pending-text font-medium">
              Sedang diservis
            </span>
          </MotionCard>

          <MotionCard
            immediate
            delay={0.15}
            className="bg-surface-container-lowest rounded-xl p-4 border border-hairline"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                Rusak Berat
              </span>
              <AlertTriangle className="w-4 h-4 text-error" />
            </div>
            <div className="text-[22px] font-bold text-ink">{brokenCount}</div>
            <span className="text-[12px] text-error font-medium">
              Perlu pengadaan
            </span>
          </MotionCard>
        </div>

        {/* Filter Bar */}
        <div className="bg-surface-alt rounded-xl p-4 border border-hairline mb-6 flex flex-col sm:flex-row gap-3 justify-between sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama aset, kode, atau ruangan..."
              className="w-full h-[38px] pl-9 pr-3 bg-surface-container-lowest text-ink rounded-lg border border-hairline text-[14px] focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {["Semua", "Baik", "Perbaikan", "Rusak"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                  statusFilter === st
                    ? "bg-ink text-surface-container-lowest"
                    : "bg-surface-container-lowest text-body border border-hairline hover:bg-surface-container"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Card View + Desktop Table */}
        <div className="flex flex-col gap-3 md:hidden">
          {filtered.map((a) => (
            <div
              key={a.code}
              className="bg-surface-container-lowest rounded-xl border border-hairline p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-mono text-[12px] font-semibold text-primary">
                    {a.code}
                  </span>
                  <h3 className="text-[14px] font-bold text-ink mt-0.5">
                    {a.name}
                  </h3>
                  <p className="text-[12px] text-body">{a.room}</p>
                </div>
                <select
                  aria-label={`Ubah kondisi ${a.name}`}
                  value={a.condition}
                  onChange={async (e) => {
                    const nextCondition = e.target.value;
                    await updateAssetCondition(a.code, nextCondition);
                    showToast(
                      `Kondisi aset ${a.code} diperbarui menjadi ${nextCondition}.`
                    );
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border-0 cursor-pointer shrink-0 focus:outline-none ${
                    COND_BADGE[a.condition]
                  }`}
                >
                  <option value="Baik">Baik</option>
                  <option value="Perbaikan">Perbaikan</option>
                  <option value="Rusak">Rusak</option>
                </select>
              </div>
              <div className="flex items-center justify-between text-[12px] text-body pt-2.5 border-t border-hairline">
                <span className="truncate">{a.report}</span>
                <span className="text-muted shrink-0">{a.inspected}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block bg-surface-container-lowest rounded-xl border border-hairline overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-surface-alt border-b border-hairline text-[11px] text-muted uppercase tracking-wider">
                  <th className="px-4 py-3 font-semibold">Kode Aset</th>
                  <th className="px-4 py-3 font-semibold">Nama Fasilitas</th>
                  <th className="px-4 py-3 font-semibold">Lokasi Ruangan</th>
                  <th className="px-4 py-3 font-semibold">Kondisi</th>
                  <th className="px-4 py-3 font-semibold">Riwayat Laporan</th>
                  <th className="px-4 py-3 font-semibold">Inspeksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline text-[13px]">
                {filtered.map((a) => (
                  <tr
                    key={a.code}
                    className="hover:bg-surface-alt/60 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono font-semibold text-ink whitespace-nowrap">
                      {a.code}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-ink">
                      {a.name}
                    </td>
                    <td className="px-4 py-3.5 text-body whitespace-nowrap">
                      {a.room}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <select
                        aria-label={`Ubah kondisi ${a.name}`}
                        value={a.condition}
                        onChange={async (e) => {
                          const nextCondition = e.target.value;
                          await updateAssetCondition(a.code, nextCondition);
                          showToast(
                            `Kondisi aset ${a.code} diperbarui menjadi ${nextCondition}.`
                          );
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border-0 cursor-pointer focus:outline-none ${
                          COND_BADGE[a.condition]
                        }`}
                      >
                        <option value="Baik">Baik</option>
                        <option value="Perbaikan">Perbaikan</option>
                        <option value="Rusak">Rusak</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-body whitespace-nowrap">
                      {a.report}
                    </td>
                    <td className="px-4 py-3.5 text-muted whitespace-nowrap">
                      {a.inspected}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Tambah Aset Semi-Otomatis */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAddModal(false)}
            className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-surface-container-lowest border border-hairline rounded-2xl max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6 shadow-xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[18px] font-bold text-ink">
                  Tambah Aset Fasilitas
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="text-muted hover:text-ink cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                noValidate
                onSubmit={handleCreateAsset}
                className="flex flex-col gap-4"
              >
                {assetError && (
                  <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2.5 text-[12px]">
                    {assetError}
                  </div>
                )}
                <div className="flex flex-col gap-1">
                  <label className="text-[13px] font-medium text-ink">
                    Jenis Fasilitas
                  </label>
                  <select
                    value={assetType}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="h-[40px] px-3 rounded-lg border border-hairline text-[14px] text-ink focus:outline-none focus:border-primary"
                  >
                    {assetTypes.map((t) => (
                      <option key={t.prefix} value={t.label}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[13px] font-medium text-ink">
                      Kode Aset (Otomatis / Dapat Diedit)
                    </label>
                    <button
                      type="button"
                      onClick={() => handleTypeChange(assetType)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      Generate ulang
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="h-[40px] px-3 rounded-lg border border-hairline font-mono text-[14px] text-ink focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[13px] font-medium text-ink">
                    Nama / Merek Fasilitas
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="contoh: Proyektor BenQ MX560"
                    className="h-[40px] px-3 rounded-lg border border-hairline text-[14px] text-ink focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[13px] font-medium text-ink">
                    Lokasi Ruangan
                  </label>
                  <select
                    value={selectedRoom}
                    onChange={(e) => setSelectedRoom(e.target.value)}
                    className="h-[40px] px-3 rounded-lg border border-hairline text-[14px] text-ink focus:outline-none focus:border-primary"
                  >
                    {roomOptions.map((room) => (
                      <option key={room} value={room}>
                        {room}
                      </option>
                    ))}
                    <option value="__custom__">
                      + Tulis lokasi ruangan lain...
                    </option>
                  </select>
                  {selectedRoom === "__custom__" && (
                    <input
                      type="text"
                      required
                      value={customRoom}
                      onChange={(e) => setCustomRoom(e.target.value)}
                      placeholder="Masukkan nama ruangan"
                      className="mt-2 h-[40px] px-3 rounded-lg border border-hairline text-[14px] text-ink focus:outline-none focus:border-primary"
                    />
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[13px] font-medium text-ink">
                    Kondisi Awal
                  </label>
                  <select
                    value={formCondition}
                    onChange={(e) => setFormCondition(e.target.value)}
                    className="h-[40px] px-3 rounded-lg border border-hairline text-[14px] text-ink focus:outline-none focus:border-primary"
                  >
                    <option value="Baik">Baik</option>
                    <option value="Perbaikan">Perbaikan</option>
                    <option value="Rusak">Rusak</option>
                  </select>
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="h-[40px] sm:h-[38px] w-full sm:w-auto px-4 rounded-full border border-hairline text-[13px] font-medium text-ink hover:bg-surface-alt cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="h-[40px] sm:h-[38px] w-full sm:w-auto px-5 rounded-lg bg-primary hover:bg-accent-hover text-on-primary text-[13px] font-medium cursor-pointer"
                  >
                    Simpan Aset
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AdminLayout>
  );
}
