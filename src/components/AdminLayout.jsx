import { useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Inbox,
  Building2,
  BarChart3,
  Settings,
  LogOut,
  Bell,
  RefreshCw,
  User,
  Menu,
  X,
} from "lucide-react";
import { useApp } from "../context/useApp";
import { useClickOutside } from "../hooks/useClickOutside";

export default function AdminLayout({ breadcrumb, children }) {
  const { adminProfile, reports, siteConfig, logout } = useApp();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useClickOutside(notifRef, showNotif, () => setShowNotif(false));
  useClickOutside(profileRef, showProfileMenu, () => setShowProfileMenu(false));

  const pendingReports = reports.filter((r) => r.status === "Menunggu");
  const adminInitials =
    adminProfile.nama
      .trim()
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "SP";

  const handleConfirmLogout = () => {
    logout();
    setShowLogoutModal(false);
    navigate("/login");
  };

  const navClass = ({ isActive }) =>
    isActive
      ? "flex items-center gap-3 px-3 py-2.5 rounded-lg bg-badge-resolved-bg text-badge-resolved-text font-bold text-[14px] transition-colors"
      : "flex items-center gap-3 px-3 py-2.5 rounded-lg text-body hover:bg-surface-container-high hover:text-ink font-medium text-[14px] transition-colors";

  return (
    <div className="min-h-screen bg-surface-container-lowest text-on-surface">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-ink/40 z-30 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-screen w-[240px] bg-surface-alt border-r border-hairline z-40 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col">
          <div className="h-16 px-5 flex items-center justify-between border-b border-hairline">
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src="/logo.svg"
                alt={siteConfig.appName}
                className="w-8 h-8 shrink-0"
              />
              <div className="flex flex-col">
                <span className="text-[16px] font-bold text-ink leading-none">
                  {siteConfig.appName}
                </span>
                <span className="text-[11px] text-body mt-1 leading-none">
                  Panel Admin Sarpras
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-body hover:text-ink"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4">
            <div className="px-3 pb-2">
              <span className="text-[11px] text-muted uppercase tracking-wider font-semibold">
                Menu Utama
              </span>
            </div>
            <nav className="flex flex-col gap-1">
              <NavLink
                to="/admin/laporan"
                onClick={() => setSidebarOpen(false)}
                className={navClass}
              >
                <Inbox className="w-4 h-4 shrink-0" />
                <span>Daftar Laporan Masuk</span>
              </NavLink>
              <NavLink
                to="/admin/inventaris"
                onClick={() => setSidebarOpen(false)}
                className={navClass}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Inventaris Fasilitas</span>
              </NavLink>
              <NavLink
                to="/admin/analitik"
                onClick={() => setSidebarOpen(false)}
                className={navClass}
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>Analitik &amp; Laporan</span>
              </NavLink>
              <NavLink
                to="/admin/pengaturan"
                onClick={() => setSidebarOpen(false)}
                className={navClass}
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span>Pengaturan Sistem</span>
              </NavLink>
            </nav>
          </div>
        </div>

        <div className="p-4 border-t border-hairline flex flex-col gap-2.5 bg-surface-alt">
          <Link
            to="/admin/profil"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-2.5 p-2 rounded-lg bg-surface-container-lowest border border-hairline hover:border-primary/40 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-ink text-surface-container-lowest text-[12px] font-bold flex items-center justify-center shrink-0">
              {adminInitials}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[13px] font-medium text-ink truncate leading-tight">
                {adminProfile.nama}
              </span>
              <span className="text-[11px] text-body truncate leading-tight">
                {adminProfile.jabatan}
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg text-error hover:bg-error-container/40 text-[13px] font-medium transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Main Wrapper */}
      <div className="lg:pl-[240px] flex flex-col min-h-screen overflow-x-clip">
        <header className="fixed top-0 left-0 lg:left-[240px] right-0 h-16 bg-surface-container-lowest/95 backdrop-blur-md border-b border-hairline z-20 flex items-center justify-between gap-2 px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-ink hover:bg-surface-alt shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-[13px] min-w-0">
              <span className="hidden sm:inline font-medium text-body shrink-0">
                Portal Admin
              </span>
              <span className="hidden sm:inline text-muted shrink-0">/</span>
              <span className="font-semibold text-ink truncate">
                {breadcrumb}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 relative shrink-0">
            <button
              type="button"
              onClick={() => window.location.reload()}
              title="Refresh Data"
              className="w-9 h-9 rounded-lg border border-hairline flex items-center justify-center text-body hover:text-ink hover:bg-surface-container transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <div ref={notifRef} className="relative">
              <button
                type="button"
                title="Notifikasi"
                aria-expanded={showNotif}
                onClick={() => {
                  setShowProfileMenu(false);
                  setShowNotif(!showNotif);
                }}
                className="relative w-9 h-9 rounded-lg border border-hairline flex items-center justify-center text-body hover:text-ink hover:bg-surface-container transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {pendingReports.length > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary" />
                )}
              </button>

              {showNotif && (
                <div className="fixed left-4 right-4 top-[72px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72 rounded-xl bg-surface-container-lowest border border-hairline shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-hairline">
                    <span className="text-[13px] font-bold text-ink">
                      Menunggu Verifikasi ({pendingReports.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotif(false)}
                      className="text-muted hover:text-ink cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {pendingReports.length === 0 ? (
                    <p className="text-[12px] text-body py-2">
                      Semua laporan masuk sudah diverifikasi.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {pendingReports.slice(0, 3).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setShowNotif(false);
                            navigate("/admin/laporan", {
                              state: { selectedId: item.id, statusFilter: "Semua" },
                            });
                          }}
                          className="text-left p-2 rounded-lg hover:bg-surface-alt transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono font-semibold text-primary">
                              #{item.id}
                            </span>
                            <span className="text-muted">{item.urgensi}</span>
                          </div>
                          <p className="text-[12px] font-medium text-ink truncate mt-0.5">
                            {item.judul}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div ref={profileRef} className="relative">
              <button
                type="button"
                aria-label="Menu Akun Admin"
                aria-expanded={showProfileMenu}
                title="Pengaturan Akun Admin"
                onClick={() => {
                  setShowNotif(false);
                  setShowProfileMenu(!showProfileMenu);
                }}
                className="w-9 h-9 rounded-full bg-primary hover:bg-accent-hover flex items-center justify-center text-on-primary transition-colors cursor-pointer"
              >
                <User className="w-4 h-4" />
              </button>

              {showProfileMenu && (
                <div className="fixed left-4 right-4 top-[72px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-64 rounded-xl bg-surface-container-lowest border border-hairline shadow-lg p-2 z-50">
                  <div className="px-3 py-2 border-b border-hairline mb-1">
                    <p className="text-[13px] font-bold text-ink truncate">
                      {adminProfile.nama}
                    </p>
                    <p className="text-[11px] text-body truncate">
                      {adminProfile.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      navigate("/admin/profil");
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-ink hover:bg-surface-alt transition-colors cursor-pointer"
                  >
                    <User className="w-4 h-4 text-primary" />
                    <span>Pengaturan Akun</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      navigate("/admin/pengaturan");
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-ink hover:bg-surface-alt transition-colors cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-body" />
                    <span>Pengaturan Sistem</span>
                  </button>
                  <div className="my-1 border-t border-hairline" />
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      setShowLogoutModal(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium text-error hover:bg-error-container/30 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar (Logout)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full bg-surface px-5 pb-8 pt-20 sm:px-8 sm:pb-10 sm:pt-20">
          {children}
        </main>
      </div>

      {/* Modal Konfirmasi Logout (sesuai Flowchart Hal. 6) */}
      <AnimatePresence>
        {showLogoutModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18 }}
              className="bg-surface-container-lowest border border-hairline rounded-xl max-w-sm w-full p-6 flex flex-col gap-4"
            >
              <h3 className="text-[18px] font-bold text-ink">
                Konfirmasi Keluar
              </h3>
              <p className="text-[14px] text-body">
                Apakah Anda yakin ingin keluar dari Panel Admin Sarpras?
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(false)}
                  className="h-[38px] px-4 rounded-full border border-hairline text-[14px] font-medium text-ink hover:bg-surface-alt cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmLogout}
                  className="h-[38px] px-4 rounded-lg bg-error text-on-primary text-[14px] font-medium hover:opacity-90 cursor-pointer"
                >
                  Ya, Keluar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
