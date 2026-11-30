import { useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  PlusCircle,
  History,
  User,
  LogOut,
  Bell,
  Menu,
  X,
} from "lucide-react";
import { useApp } from "../context/useApp";
import { useClickOutside } from "../hooks/useClickOutside";

export default function MahasiswaLayout({ breadcrumb, children }) {
  const { user, reports, siteConfig, logout } = useApp();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const notifRef = useRef(null);

  useClickOutside(notifRef, showNotif, () => setShowNotif(false));

  const myReports = reports.filter((r) => r.nimPelapor === user.nim);
  const activeNotifs = myReports.slice(0, 3);
  const initials =
    user.nama
      .trim()
      .split(" ")
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "MF";

  const handleConfirmLogout = () => {
    logout();
    setShowLogoutModal(false);
    navigate("/login");
  };

  const navClass = ({ isActive }) =>
    isActive
      ? "flex items-center gap-3 px-3 py-2.5 rounded-lg bg-badge-resolved-bg text-badge-resolved-text font-medium transition-colors text-[14px]"
      : "flex items-center gap-3 px-3 py-2.5 rounded-lg text-body hover:text-ink hover:bg-surface-container-high transition-colors text-[14px]";

  return (
    <div className="min-h-screen bg-surface-container-lowest text-ink">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-ink/40 z-30 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-screen w-[240px] bg-surface-alt border-r border-hairline z-40 flex flex-col justify-between p-4 transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between px-2 pt-2">
            <Link to="/" className="flex items-center gap-3">
              <img
                src="/logo.svg"
                alt={siteConfig.appName}
                className="w-8 h-8 object-contain shrink-0"
              />
              <div className="flex flex-col min-w-0">
                <span className="text-[16px] font-bold text-ink leading-tight">
                  {siteConfig.appName}
                </span>
                <span className="text-[12px] text-body leading-none mt-0.5">
                  Portal Mahasiswa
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

          <nav className="flex flex-col gap-1">
            <NavLink
              to="/mahasiswa/lapor"
              onClick={() => setSidebarOpen(false)}
              className={navClass}
            >
              <PlusCircle className="w-5 h-5" />
              <span>Buat Laporan</span>
            </NavLink>
            <NavLink
              to="/mahasiswa/riwayat"
              onClick={() => setSidebarOpen(false)}
              className={navClass}
            >
              <History className="w-5 h-5" />
              <span>Riwayat Laporan</span>
            </NavLink>
            <NavLink
              to="/mahasiswa/profil"
              onClick={() => setSidebarOpen(false)}
              className={navClass}
            >
              <User className="w-5 h-5" />
              <span>Profil</span>
            </NavLink>
          </nav>
        </div>

        <div className="flex flex-col gap-3 pt-4 border-t border-hairline">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-on-primary" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[14px] font-medium text-ink truncate">
                {user.nama}
              </span>
              <span className="text-[12px] text-body truncate">Mahasiswa</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-body hover:text-error hover:bg-error-container/40 transition-colors text-[14px] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="lg:pl-[240px] flex flex-col min-h-screen overflow-x-clip">
        {/* Top Bar */}
        <header className="fixed top-0 left-0 lg:left-[240px] right-0 h-16 bg-surface-container-lowest/95 backdrop-blur-md border-b border-hairline z-20 flex items-center justify-between gap-2 px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-ink hover:bg-surface-alt shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav className="flex items-center gap-1.5 text-[12px] min-w-0">
              <span className="text-body hidden sm:inline shrink-0">
                Portal Mahasiswa
              </span>
              <span className="text-muted hidden sm:inline shrink-0">/</span>
              <span className="text-ink font-medium text-[14px] sm:text-[12px] truncate">
                {breadcrumb}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 relative shrink-0">
            <div ref={notifRef} className="relative">
              <button
                type="button"
                aria-label="Notifikasi"
                aria-expanded={showNotif}
                onClick={() => setShowNotif(!showNotif)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-body hover:text-ink hover:bg-surface-alt transition-colors relative cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {activeNotifs.length > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-accent-light" />
                )}
              </button>

              {showNotif && (
                <div className="fixed left-4 right-4 top-[72px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72 rounded-xl bg-surface-container-lowest border border-hairline shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-hairline">
                    <span className="text-[13px] font-bold text-ink">
                      Pembaruan Laporan Anda
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNotif(false)}
                      className="text-muted hover:text-ink cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {activeNotifs.length === 0 ? (
                    <p className="text-[12px] text-body py-2">
                      Belum ada pembaruan laporan.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {activeNotifs.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setShowNotif(false);
                            navigate("/mahasiswa/riwayat", {
                              state: { selectedId: item.id },
                            });
                          }}
                          className="text-left p-2 rounded-lg hover:bg-surface-alt transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono font-semibold text-primary">
                              #{item.id}
                            </span>
                            <span className="font-medium text-ink">
                              {item.status}
                            </span>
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

            <div className="h-5 w-px bg-hairline hidden sm:block" />
            <Link
              to="/mahasiswa/profil"
              className="flex items-center gap-2.5"
            >
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary text-[11px] font-bold shrink-0">
                {initials}
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="text-[13px] font-medium text-ink leading-tight">
                  {user.nama}
                </span>
                <span className="text-[11px] text-muted leading-tight">
                  {user.nim}
                </span>
              </div>
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full bg-surface px-5 pb-8 pt-20 sm:px-8 sm:pb-10 sm:pt-20 lg:px-10">
          {children}
        </main>
      </div>

      {/* Modal Konfirmasi Logout (sesuai Flowchart Hal. 2) */}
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
                Apakah Anda yakin ingin mengakhiri sesi dan keluar dari Portal
                Mahasiswa?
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
