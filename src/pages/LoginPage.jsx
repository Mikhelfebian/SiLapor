import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  X,
  Eye,
  EyeOff,
  Loader2,
  HelpCircle,
} from "lucide-react";
import FloatingDoodles from "../components/FloatingDoodles";
import MotionCard from "../components/MotionCard";
import { useApp } from "../context/useApp";

export default function LoginPage() {
  const { user, siteConfig, authenticate, requestPasswordReset, logout } =
    useApp();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotNote, setForgotNote] = useState("");
  const [forgotStatus, setForgotStatus] = useState({ ok: false, message: "" });

  useEffect(() => {
    if (!showForgotModal) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setShowForgotModal(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showForgotModal]);

  const triggerShake = () => {
    setIsShaking(true);
  };

  const handleOpenForgot = () => {
    setForgotIdentifier(identifier);
    setForgotNote("");
    setForgotStatus({ ok: false, message: "" });
    setShowForgotModal(true);
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    const res = await requestPasswordReset(forgotIdentifier, forgotNote);
    setForgotStatus(res);
    if (res.ok) {
      setForgotNote("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!identifier.trim() || !password.trim()) {
      setErrorMsg("Harap isi username dan password terlebih dahulu.");
      triggerShake();
      return;
    }

    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const result = await authenticate(identifier, password, rememberMe);
      setIsSubmitting(false);

      if (result.ok) {
        navigate(
          result.role === "admin" ? "/admin/laporan" : "/mahasiswa/lapor"
        );
        return;
      }

      setErrorMsg(result.message);
      triggerShake();
    } catch {
      setIsSubmitting(false);
      setErrorMsg("Terjadi kendala koneksi ke server. Silakan coba lagi.");
      triggerShake();
    }
  };

  return (
    <div className="bg-surface-alt text-on-surface min-h-screen flex flex-col justify-between overflow-x-clip">
      {/* Header */}
      <header className="fixed top-0 left-0 w-full z-50 bg-surface-alt/90 backdrop-blur-md border-b border-hairline">
        <div className="h-16 max-w-[1229px] mx-auto px-4 md:px-8 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.svg"
              alt={siteConfig.appName}
              className="w-8 h-8 shrink-0"
            />
            <span className="text-[16px] font-bold text-ink tracking-tight truncate">
              {siteConfig.appName}{" "}
              <span className="hidden sm:inline text-[14px] text-body font-normal">
                - {siteConfig.shortSubtitle}
              </span>
            </span>
          </Link>

          <Link
            to="/"
            className="text-[14px] font-medium text-primary hover:text-accent-hover transition-colors flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </Link>
        </div>
      </header>

      {/* Main Card with Floating Doodles */}
      <main className="relative w-full pt-24 pb-12 px-4 flex-1 flex items-center justify-center overflow-hidden">
        <FloatingDoodles variant="login" />

        <motion.div
          animate={{ x: isShaking ? [0, -7, 7, -4, 4, 0] : 0 }}
          transition={{ duration: 0.36, ease: "easeInOut" }}
          onAnimationComplete={() => {
            if (isShaking) setIsShaking(false);
          }}
          className="relative z-10 w-full max-w-[420px]"
        >
          <MotionCard
            immediate
            hover={false}
            className="w-full bg-surface-container-lowest/95 backdrop-blur-sm border border-hairline rounded-2xl p-6 md:p-8 flex flex-col gap-6 shadow-sm"
          >
            <div className="flex flex-col items-center text-center gap-2">
              <img
                src="/logo.svg"
                alt={siteConfig.appName}
                className="w-11 h-11 mb-1"
              />
              <h1 className="text-[22px] font-bold text-ink tracking-tight">
                Masuk ke {siteConfig.appName}
              </h1>
              <p className="text-[14px] text-body">
                Masukkan NIM / username dan password akun Anda untuk melanjutkan.
              </p>
            </div>

            {/* Active Session Notice */}
            <AnimatePresence>
              {user.isLoggedIn && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="rounded-lg bg-badge-resolved-bg/70 border border-primary/20 p-3 flex flex-col gap-2 text-[12px] text-ink"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span>
                      Anda masih memiliki sesi aktif sebagai{" "}
                      <strong>
                        {user.role === "admin" ? "Admin Sarpras" : user.nama}
                      </strong>
                      .
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pl-6">
                    <Link
                      to={
                        user.role === "admin"
                          ? "/admin/laporan"
                          : "/mahasiswa/lapor"
                      }
                      className="font-semibold text-primary hover:underline"
                    >
                      Lanjutkan ke Portal
                    </Link>
                    <span className="text-muted">•</span>
                    <button
                      type="button"
                      onClick={logout}
                      className="font-medium text-error hover:underline cursor-pointer"
                    >
                      Akhiri Sesi
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error Alert */}
            <AnimatePresence>
              {errorMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-lg bg-error-container text-on-error-container p-3 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                  <div className="text-[12px] flex-1">{errorMsg}</div>
                  <button
                    type="button"
                    onClick={() => setErrorMsg("")}
                    className="text-on-error-container hover:opacity-75 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Unified Form */}
            <form
              noValidate
              onSubmit={handleSubmit}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="identifier"
                  className="text-[14px] font-medium text-ink"
                >
                  Username / NIM
                </label>
                <input
                  id="identifier"
                  type="text"
                  autoFocus
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="Contoh: 2509116056 atau username"
                  className="w-full h-[42px] px-3 text-[14px] text-ink placeholder:text-muted bg-surface-container-lowest border border-hairline rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="password"
                    className="text-[14px] font-medium text-ink"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleOpenForgot}
                    className="text-[12px] font-medium text-primary hover:text-accent-hover hover:underline cursor-pointer"
                  >
                    Lupa password?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg("");
                    }}
                    placeholder="••••••••"
                    className="w-full h-[42px] pl-3 pr-10 text-[14px] text-ink placeholder:text-muted bg-surface-container-lowest border border-hairline rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Sembunyikan password" : "Lihat password"
                    }
                    className="absolute right-2.5 p-1 text-body hover:text-ink cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-[13px] text-body select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-hairline accent-primary cursor-pointer"
                />
                <span>Ingat sesi saya di perangkat ini</span>
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-[42px] mt-1 bg-primary text-on-primary hover:bg-accent-hover disabled:opacity-75 text-[15px] font-medium rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <p className="text-center text-[12px] text-muted leading-relaxed">
                Sistem akan mengarahkan Anda secara otomatis sesuai peran akun
                (Mahasiswa atau Admin).
              </p>
            </form>
          </MotionCard>
        </motion.div>
      </main>

      <footer className="relative z-10 w-full bg-surface-alt py-4 border-t border-hairline">
        <div className="max-w-[1229px] mx-auto px-4 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-body">
          <div>
            {siteConfig.appName} • {siteConfig.copyright}
          </div>
          <Link to="/" className="hover:text-ink">
            Kembali ke Beranda
          </Link>
        </div>
      </footer>

      {/* Modal Lupa Password */}
      <AnimatePresence>
        {showForgotModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowForgotModal(false)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-hairline bg-surface-container-lowest p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-alt text-primary">
                    <HelpCircle className="h-5 w-5" />
                  </div>
                  <h2 className="text-[17px] font-bold text-ink">
                    Bantuan Akses Akun
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="rounded-lg p-1 text-muted hover:bg-surface-alt hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 text-[13px] leading-relaxed text-body">
                Masukkan username akun Anda untuk mengirim permintaan reset
                password ke administrator sarana prasarana{" "}
                <strong className="text-ink">{siteConfig.appName}</strong>.
              </p>

              {forgotStatus.message && (
                <div
                  className={`mt-3 rounded-lg p-3 text-[12px] leading-relaxed ${
                    forgotStatus.ok
                      ? "bg-badge-resolved-bg text-badge-resolved-text font-medium"
                      : "bg-error-container text-on-error-container"
                  }`}
                >
                  {forgotStatus.message}
                </div>
              )}

              <form onSubmit={handleRequestReset} className="mt-4 flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-medium text-ink">
                    Username atau Email Akun
                  </label>
                  <input
                    type="text"
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder="contoh: user"
                    className="h-[38px] px-3 rounded-lg border border-hairline text-[13px] text-ink focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-medium text-ink">
                    Catatan / No. WhatsApp (Opsional)
                  </label>
                  <input
                    type="text"
                    value={forgotNote}
                    onChange={(e) => setForgotNote(e.target.value)}
                    placeholder="contoh: 0812xxxx untuk konfirmasi"
                    className="h-[38px] px-3 rounded-lg border border-hairline text-[13px] text-ink focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="mt-2 flex flex-col-reverse sm:flex-row justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="h-[38px] rounded-full border border-hairline px-4 text-[13px] font-medium text-ink transition-colors hover:bg-surface-alt cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    className="h-[38px] rounded-lg bg-primary px-4 text-[13px] font-medium text-on-primary transition-colors hover:bg-accent-hover cursor-pointer"
                  >
                    Ajukan Reset
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
