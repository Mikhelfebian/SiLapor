import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "motion/react";
import {
  Check,
  LogIn,
  FileEdit,
  ClipboardCheck,
  History,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ShieldCheck,
  GraduationCap,
  Clock,
  Wrench,
  XCircle,
  Menu,
  X,
  Info,
  ChevronDown,
} from "lucide-react";
import AnimatedTitle from "../components/AnimatedTitle";
import FloatingDoodles from "../components/FloatingDoodles";
import MotionCard from "../components/MotionCard";
import { useApp } from "../context/useApp";
import { gsap, ScrollTrigger } from "../lib/gsap";
import { prefersReducedMotion, scrollTo } from "../lib/smoothScroll";

const NAV_ITEMS = [
  { id: "beranda", label: "Beranda", target: null },
  { id: "alur", label: "Alur Kerja", target: "#alur" },
  { id: "peran", label: "Peran Pengguna", target: "#peran" },
  { id: "status", label: "Status Laporan", target: "#status" },
];

const PREVIEW_STATES = {
  Menunggu: {
    badgeClass: "bg-badge-pending-bg text-badge-pending-text",
    progressWidth: "0%",
    desc: "Laporan baru berhasil dikirim dan sedang menunggu pemeriksaan kelayakan oleh admin sarana prasarana.",
  },
  Diproses: {
    badgeClass: "bg-badge-progress-bg text-ink",
    progressWidth: "50%",
    desc: "Laporan telah diverifikasi admin dan sedang dalam tahap penanganan oleh teknisi sarana prasarana.",
  },
  Selesai: {
    badgeClass: "bg-badge-resolved-bg text-badge-resolved-text",
    progressWidth: "100%",
    desc: "Perbaikan fasilitas telah rampung dilakukan oleh teknisi dan ruangan siap digunakan kembali.",
  },
};

const ALUR_LIST = [
  {
    id: "buat-laporan",
    step: "01",
    title: "01. Login & Buat Laporan",
    icon: FileEdit,
    summary:
      "Masuk ke portal mahasiswa, lalu isi lokasi ruangan, kategori kerusakan, deskripsi, dan unggah foto bukti.",
    footerLabel: "Status awal: Menunggu",
    badgeText: "Tahap 01 • Menunggu",
    badgeClass: "bg-badge-pending-bg text-badge-pending-text",
    detailIntro:
      "Mahasiswa melaporkan kendala fasilitas kampus secara terstruktur melalui formulir digital yang tervalidasi agar tim pengelola langsung mendapat informasi yang lengkap.",
    steps: [
      "Masuk menggunakan akun Mahasiswa (NIM atau email kampus) untuk mengakses Portal Mahasiswa.",
      "Pilih lokasi ruangan dan kategori kerusakan (Proyektor, AC, PC/Jaringan, Kelistrikan, Furnitur, atau Papan Tulis).",
      "Tuliskan deskripsi gejala kerusakan secara jelas dan unggah foto bukti (JPG/PNG maksimal 5MB).",
      "Klik Kirim Laporan; sistem memvalidasi kelengkapan data lalu menyimpan tiket dengan status Menunggu.",
    ],
    note: "Jika pengisian dibatalkan sebelum dikirim, data laporan tidak akan disimpan ke dalam sistem.",
  },
  {
    id: "verifikasi-admin",
    step: "02",
    title: "02. Verifikasi Admin",
    icon: ClipboardCheck,
    summary:
      "Admin memeriksa kelayakan laporan masuk untuk menerima (Diproses) atau menolak beserta alasan yang jelas.",
    footerLabel: "Validasi & Tindak Lanjut",
    badgeText: "Tahap 02 • Verifikasi",
    badgeClass: "bg-badge-progress-bg text-badge-progress-text",
    detailIntro:
      "Setiap laporan berstatus Menunggu akan ditinjau oleh admin sarana prasarana berdasarkan deskripsi dan foto bukti untuk memastikan kelayakan penanganan.",
    steps: [
      "Admin membuka Daftar Laporan Masuk dan memeriksa detail pelapor, lokasi, kategori, deskripsi, serta foto bukti.",
      "Jika laporan valid, admin menugaskan teknisi dan menerima laporan sehingga status berubah menjadi Diproses.",
      "Jika laporan tidak valid atau duplikat, admin menolak laporan disertai alasan penolakan yang jelas (status Ditolak).",
      "Setelah perbaikan rampung, admin memperbarui status laporan dari Diproses menjadi Selesai.",
    ],
    note: "Laporan yang sudah berstatus Selesai atau Ditolak bersifat final dan tidak memerlukan tindakan lanjutan.",
  },
  {
    id: "pantau-riwayat",
    step: "03",
    title: "03. Pantau Riwayat",
    icon: History,
    summary:
      "Mahasiswa dapat membuka menu Riwayat Laporan kapan saja untuk melihat detail dan status perbaikan terbaru.",
    footerLabel: "Transparan & Terdata",
    badgeText: "Tahap 03 • Transparan",
    badgeClass: "bg-badge-resolved-bg text-badge-resolved-text",
    detailIntro:
      "Mahasiswa dapat memantau perkembangan perbaikan fasilitas secara transparan dari awal pelaporan hingga selesai tanpa perlu menanyakan secara manual.",
    steps: [
      "Buka menu Riwayat Laporan untuk melihat seluruh tiket yang pernah Anda kirimkan.",
      "Gunakan filter status (Semua, Menunggu, Diproses, Selesai, Ditolak) untuk menyaring laporan tertentu.",
      "Pilih salah satu tiket guna melihat stepper progres penanganan, teknisi yang bertugas, dan foto bukti.",
      "Jika laporan berstatus Ditolak, kotak alasan penolakan dari admin akan ditampilkan secara transparan.",
    ],
    note: "Setiap pembaruan status oleh admin akan langsung terlihat pada halaman Riwayat Laporan mahasiswa.",
  },
];

const STATUS_LIST = [
  {
    name: "Menunggu",
    badgeClass: "text-badge-pending-text bg-badge-pending-bg",
    icon: Clock,
    desc: "Laporan baru berhasil dikirim mahasiswa dan menunggu pemeriksaan kelayakan oleh admin.",
  },
  {
    name: "Diproses",
    badgeClass: "text-ink bg-badge-progress-bg",
    icon: Wrench,
    desc: "Laporan telah diverifikasi dan diterima admin untuk segera ditangani oleh tim sarpras.",
  },
  {
    name: "Selesai",
    badgeClass: "text-badge-resolved-text bg-badge-resolved-bg",
    icon: CheckCircle2,
    desc: "Perbaikan fasilitas telah rampung dan status diperbarui oleh admin.",
  },
  {
    name: "Ditolak",
    badgeClass: "text-[#B91C1C] bg-[#FEE2E2]",
    icon: XCircle,
    desc: "Laporan tidak valid atau tidak dapat diproses, dilengkapi alasan penolakan dari admin.",
  },
];

const FAQ_LIST = [
  {
    q: "Apakah wajib melampirkan foto bukti saat membuat laporan?",
    a: "Ya. Foto bukti (format JPG/PNG maksimal 5MB) wajib dilampirkan agar tim admin dan teknisi dapat memverifikasi kondisi kerusakan dengan cepat dan akurat.",
  },
  {
    q: "Berapa lama laporan diverifikasi oleh admin?",
    a: "Laporan yang dikirim dengan foto bukti dan deskripsi jelas akan diperiksa oleh admin sarana prasarana dalam waktu kurang dari 2 jam kerja perkuliahan.",
  },
  {
    q: "Bagaimana jika laporan saya berstatus Ditolak?",
    a: "Admin akan menyertakan alasan penolakan (misalnya laporan duplikat atau lokasi tidak sesuai) yang dapat langsung Anda lihat pada halaman Riwayat Laporan.",
  },
  {
    q: "Siapa saja yang dapat masuk ke sistem SiLapor?",
    a: "Sistem menyediakan dua portal akses melalui satu halaman masuk: Portal Mahasiswa untuk pelaporan dan pemantauan tiket, serta Panel Admin Sarpras untuk verifikasi dan tindak lanjut.",
  },
];

export default function LandingPage() {
  const { facilityCategories, siteConfig } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("beranda");
  const [navHidden, setNavHidden] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [previewStatus, setPreviewStatus] = useState("Diproses");
  const [selectedAlur, setSelectedAlur] = useState(null);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const pageRef = useRef(null);
  const heroSectionRef = useRef(null);
  const heroBgRef = useRef(null);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    const prev = scrollY.getPrevious() ?? 0;
    setIsScrolled(latest > 24);
    setShowBackToTop(latest > 420);

    if (mobileMenuOpen || selectedAlur || latest < 60) {
      setNavHidden(false);
      return;
    }

    if (latest > prev + 3 && latest > 90) {
      setNavHidden(true);
    } else if (latest < prev - 3) {
      setNavHidden(false);
    }
  });

  useEffect(() => {
    if (!selectedAlur) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelectedAlur(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedAlur]);

  const closeMenu = () => setMobileMenuOpen(false);

  const handleNavClick = (e, item) => {
    e.preventDefault();
    closeMenu();
    setActiveSection(item.id);
    if (item.target) {
      scrollTo(item.target);
    } else {
      scrollTo(0);
    }
  };

  useLayoutEffect(() => {
    const context = gsap.context(() => {
      if (!prefersReducedMotion() && heroBgRef.current) {
        gsap.to(heroBgRef.current, {
          yPercent: 12,
          ease: "none",
          scrollTrigger: {
            trigger: heroSectionRef.current,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      ["alur", "peran", "status"].forEach((sectionId) => {
        const el = document.getElementById(sectionId);
        if (!el) return;

        ScrollTrigger.create({
          trigger: el,
          start: "top 45%",
          end: "bottom 45%",
          onEnter: () => setActiveSection(sectionId),
          onEnterBack: () => setActiveSection(sectionId),
          ...(sectionId === "alur"
            ? { onLeaveBack: () => setActiveSection("beranda") }
            : {}),
        });
      });
    }, pageRef);

    return () => context.revert();
  }, []);

  const SelectedAlurIcon = selectedAlur?.icon;
  const activePreview = PREVIEW_STATES[previewStatus];

  return (
    <div
      ref={pageRef}
      className="flex min-h-screen flex-col overflow-x-clip bg-surface text-on-surface"
    >
      <motion.header
        initial={false}
        animate={{ y: navHidden ? "-100%" : "0%" }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className={`fixed inset-x-0 top-0 z-50 border-b border-hairline transition-shadow duration-200 ${
          isScrolled
            ? "bg-surface-container-lowest/95 backdrop-blur-md shadow-sm"
            : "bg-surface-container-lowest/90 backdrop-blur-sm"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1229px] items-center justify-between gap-3 px-4 sm:px-gutter">
          <a
            href="#top"
            onClick={(e) => handleNavClick(e, NAV_ITEMS[0])}
            className="flex min-w-0 items-center gap-2.5 sm:gap-3"
          >
            <img
              alt={`${siteConfig.appName} Logo`}
              className="h-8 w-8 shrink-0 object-contain"
              src="/logo.svg"
            />
            <div className="flex min-w-0 flex-col">
              <span className="text-[16px] font-bold leading-tight text-ink">
                {siteConfig.appName}
              </span>
              <span className="truncate text-[11px] font-medium leading-tight text-muted sm:text-[12px]">
                {siteConfig.shortSubtitle}
              </span>
            </div>
          </a>

          <nav className="hidden items-center gap-1.5 text-[14px] md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.target || "#top"}
                  onClick={(e) => handleNavClick(e, item)}
                  className={`relative rounded-lg px-3.5 py-2 transition-all duration-200 ${
                    isActive
                      ? "font-bold text-ink"
                      : "font-medium text-body hover:bg-surface-alt hover:text-primary"
                  }`}
                >
                  <span className="relative z-10">{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 -z-0 rounded-lg bg-surface-alt"
                    />
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-x-3 bottom-1 h-[2px] rounded-full bg-primary"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              className="hidden h-[38px] items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[14px] font-medium text-on-primary transition-colors hover:bg-accent-hover sm:inline-flex"
            >
              <LogIn className="h-4 w-4" />
              Masuk
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle Menu"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-ink transition-colors hover:bg-surface-alt md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-hairline bg-surface-container-lowest px-4 py-4 md:hidden"
            >
              <nav className="flex flex-col space-y-1.5 text-[15px]">
                {NAV_ITEMS.map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={item.target || "#top"}
                      onClick={(e) => handleNavClick(e, item)}
                      className={`rounded-lg px-3 py-2.5 transition-colors ${
                        isActive
                          ? "bg-surface-alt font-bold text-ink"
                          : "font-medium text-body hover:bg-surface-alt hover:text-primary"
                      }`}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </nav>

              <div className="mt-3 border-t border-hairline pt-3 sm:hidden">
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="inline-flex h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[15px] font-medium text-on-primary transition-colors hover:bg-accent-hover"
                >
                  <LogIn className="h-4 w-4" />
                  Masuk ke {siteConfig.appName}
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      <main className="w-full flex-1 pt-16">
        <section
          id="top"
          ref={heroSectionRef}
          className="relative w-full overflow-hidden bg-ink py-10 sm:py-20 md:py-26"
        >
          <div ref={heroBgRef} className="absolute -inset-6 z-0">
            <img
              src={siteConfig.heroImage}
              alt={siteConfig.heroImageAlt}
              className="h-full w-full object-cover object-bottom"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F2547]/95 via-[#0F2547]/80 to-[#0F2547]/75" />
          </div>

          <FloatingDoodles variant="hero" />

          <div className="relative z-10 mx-auto flex max-w-[1229px] flex-col items-center px-4 text-center sm:px-gutter">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mb-4 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-white/20 bg-surface-container-lowest/15 px-3.5 py-1.5 text-[11px] backdrop-blur-sm sm:mb-6 sm:text-[12px]"
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-accent-light" />
              <span className="font-medium text-white">
                Sistem Pelaporan Kerusakan Fasilitas Kampus
              </span>
            </motion.div>

            <AnimatedTitle
              as="h1"
              text="Laporkan kerusakan fasilitas kampus secara terdata dan transparan."
              className="max-w-4xl text-[30px] font-bold leading-[1.12] tracking-[-1px] text-white sm:text-[44px] sm:leading-[1.08] sm:tracking-[-1.8px] md:text-[54px]"
              start="top 98%"
            />

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.25 }}
              className="mt-3.5 max-w-2xl text-[15px] leading-relaxed text-surface-container-high sm:mt-4 sm:text-[18px] md:text-[20px]"
            >
              Masuk dengan akun Mahasiswa untuk melaporkan kendala atau kerusakan
              pada fasilitas kampus, lalu pantau status penanganannya langsung
              dari riwayat laporan.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.35 }}
              className="mt-6 flex w-full flex-col items-center justify-center gap-2.5 sm:mt-8 sm:w-auto sm:flex-row sm:gap-4"
            >
              <Link
                to="/login"
                className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-primary-container px-6 text-[15px] font-medium text-on-primary transition-colors hover:bg-accent-hover sm:w-auto sm:text-[16px]"
              >
                <LogIn className="h-4 w-4" />
                Masuk untuk Melapor
              </Link>
              <a
                href="#alur"
                onClick={(e) => handleNavClick(e, NAV_ITEMS[1])}
                className="inline-flex h-[42px] w-full items-center justify-center rounded-lg border border-white/30 bg-surface-container-lowest/15 px-6 text-[15px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-surface-container-lowest/25 sm:w-auto sm:text-[16px]"
              >
                Pelajari Alur
              </a>
            </motion.div>

            {/* Interactive Preview Card */}
            <div className="mt-7 w-full max-w-xl text-left sm:mt-12">
              <MotionCard
                delay={0.4}
                immediate
                className="flex flex-col justify-between rounded-xl border border-hairline bg-surface-container-lowest/95 p-4 backdrop-blur-sm sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex rounded bg-surface-alt px-2.5 py-1 text-[11px] font-bold text-ink sm:text-[12px]">
                    Pratinjau Interaktif Riwayat
                  </span>
                  <div className="flex items-center gap-1 rounded-full bg-surface-alt p-0.5">
                    {["Menunggu", "Diproses", "Selesai"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setPreviewStatus(st)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          previewStatus === st
                            ? activePreview.badgeClass
                            : "text-body hover:text-ink"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-body sm:text-[12px]">
                    Lab Komputer 1 • Kategori: Proyektor
                  </p>
                  <h2 className="mt-1 text-[18px] font-bold tracking-[-0.25px] text-ink sm:text-[22px]">
                    Proyektor tidak menyala
                  </h2>
                  <p className="mt-1.5 text-[13px] text-body sm:mt-2 sm:text-[14px]">
                    {activePreview.desc}
                  </p>
                </div>

                <div className="mt-5 border-t border-hairline pt-4 sm:mt-6 sm:pt-5">
                  <div className="relative flex items-center justify-between">
                    <div className="absolute left-4 right-4 top-3.5 z-0 h-[2px] bg-surface-container">
                      <motion.div
                        animate={{ width: activePreview.progressWidth }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                        className="h-full bg-primary-container"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewStatus("Menunggu")}
                      className="relative z-10 flex flex-col items-center cursor-pointer"
                    >
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-container text-on-primary">
                        <Check className="h-4 w-4" />
                      </div>
                      <span
                        className={`mt-2 text-[11px] sm:text-[12px] ${
                          previewStatus === "Menunggu"
                            ? "font-bold text-primary-container"
                            : "font-medium text-ink"
                        }`}
                      >
                        Menunggu
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewStatus("Diproses")}
                      className="relative z-10 flex flex-col items-center cursor-pointer"
                    >
                      {previewStatus === "Selesai" ? (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-container text-on-primary">
                          <Check className="h-4 w-4" />
                        </div>
                      ) : previewStatus === "Diproses" ? (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-primary-container bg-surface-container-lowest">
                          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-primary-container" />
                        </div>
                      ) : (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-hairline bg-surface-container">
                          <span className="h-2 w-2 rounded-full bg-muted" />
                        </div>
                      )}
                      <span
                        className={`mt-2 text-[11px] sm:text-[12px] ${
                          previewStatus === "Diproses"
                            ? "font-bold text-primary-container"
                            : previewStatus === "Selesai"
                            ? "font-medium text-ink"
                            : "text-muted"
                        }`}
                      >
                        Diproses
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewStatus("Selesai")}
                      className="relative z-10 flex flex-col items-center cursor-pointer"
                    >
                      {previewStatus === "Selesai" ? (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-container text-on-primary">
                          <Check className="h-4 w-4" />
                        </div>
                      ) : (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-hairline bg-surface-container">
                          <span className="h-2 w-2 rounded-full bg-muted" />
                        </div>
                      )}
                      <span
                        className={`mt-2 text-[11px] sm:text-[12px] ${
                          previewStatus === "Selesai"
                            ? "font-bold text-primary-container"
                            : "text-muted"
                        }`}
                      >
                        Selesai
                      </span>
                    </button>
                  </div>
                </div>
              </MotionCard>
            </div>
          </div>
        </section>

        <section
          id="alur"
          className="relative w-full scroll-mt-16 overflow-hidden bg-surface-container-lowest py-14 sm:py-20"
        >
          <FloatingDoodles variant="section" />
          <div className="relative z-10 mx-auto max-w-[1229px] px-4 sm:px-gutter">
            <div className="mx-auto max-w-2xl text-center">
              <AnimatedTitle
                as="h2"
                text="Alur pelaporan yang jelas dari awal hingga selesai."
                className="text-[26px] font-bold leading-[1.15] tracking-[-1px] text-ink sm:text-[36px] sm:tracking-[-1.5px] md:text-[42px]"
              />
              <p className="mt-3 text-[14px] text-body sm:text-[16px]">
                Setiap laporan tercatat rapi dan terhubung langsung dengan
                pengelola sarana prasarana. Klik kartu untuk melihat detail
                alur.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:mt-12 md:grid-cols-3 sm:gap-8">
              {ALUR_LIST.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <MotionCard
                    key={item.id}
                    as="button"
                    type="button"
                    delay={idx * 0.08}
                    onClick={() => setSelectedAlur(item)}
                    className="group flex flex-col justify-between rounded-xl border border-hairline bg-surface-container-lowest p-6 text-left transition-colors hover:border-primary/40 sm:p-8 cursor-pointer"
                  >
                    <div>
                      <div className="mb-6 flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-alt text-ink transition-colors group-hover:bg-badge-resolved-bg group-hover:text-badge-resolved-text">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="rounded-full bg-surface-alt px-2.5 py-1 text-[11px] font-medium text-body transition-colors group-hover:text-primary">
                          Lihat Detail
                        </span>
                      </div>
                      <h3 className="mb-2 text-[20px] font-bold tracking-[-0.25px] text-ink sm:text-[22px]">
                        {item.title}
                      </h3>
                      <p className="text-[14px] leading-relaxed text-body">
                        {item.summary}
                      </p>
                    </div>
                    <div className="mt-8 flex w-full items-center justify-between border-t border-hairline pt-4 text-muted transition-colors group-hover:text-primary">
                      <span className="text-[12px] font-medium">
                        {item.footerLabel}
                      </span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </div>
                  </MotionCard>
                );
              })}
            </div>
          </div>
        </section>

        <section
          id="peran"
          className="w-full scroll-mt-16 bg-surface-alt py-14 sm:py-20"
        >
          <div className="mx-auto max-w-[1229px] px-4 sm:px-gutter">
            <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
              <AnimatedTitle
                as="h2"
                text="Dirancang untuk Mahasiswa dan Admin"
                className="text-[26px] font-bold tracking-tight text-ink sm:text-[32px]"
              />
              <p className="mt-2 text-[14px] text-body sm:text-[15px]">
                Satu pintu masuk dengan hak akses dan fitur yang disesuaikan
                berdasarkan peran pengguna.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2">
              <MotionCard
                delay={0}
                className="rounded-xl border border-hairline bg-surface-container-lowest p-6 sm:p-8"
              >
                <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-badge-resolved-bg text-badge-resolved-text">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <h3 className="mb-2 text-[20px] font-bold text-ink">
                  Portal Mahasiswa
                </h3>
                <p className="mb-5 text-[14px] text-body">
                  Memudahkan mahasiswa melaporkan kendala fasilitas kampus dan
                  memantau progresnya.
                </p>
                <ul className="space-y-2.5 text-[14px] text-ink">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-primary-container" />
                    <span>Buat laporan kerusakan lengkap dengan foto bukti</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-primary-container" />
                    <span>Lihat riwayat serta detail status laporan pribadi</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-primary-container" />
                    <span>Kelola dan perbarui informasi profil akun</span>
                  </li>
                </ul>
              </MotionCard>

              <MotionCard
                delay={0.1}
                className="rounded-xl border border-hairline bg-surface-container-lowest p-6 sm:p-8"
              >
                <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-lg bg-badge-progress-bg text-ink">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="mb-2 text-[20px] font-bold text-ink">
                  Panel Admin Sarpras
                </h3>
                <p className="mb-5 text-[14px] text-body">
                  Membantu staf pengelola memverifikasi laporan masuk dan
                  memperbarui status perbaikan.
                </p>
                <ul className="space-y-2.5 text-[14px] text-ink">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-primary-container" />
                    <span>Lihat daftar dan detail seluruh laporan masuk</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-primary-container" />
                    <span>Terima laporan (Diproses) atau Tolak dengan alasan</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-primary-container" />
                    <span>Perbarui status penanganan hingga Selesai</span>
                  </li>
                </ul>
              </MotionCard>
            </div>
          </div>
        </section>

        <section
          id="status"
          className="w-full scroll-mt-16 bg-surface-container-lowest py-14 sm:py-20"
        >
          <div className="mx-auto max-w-[1229px] px-4 sm:px-gutter">
            <div className="mb-10 max-w-2xl">
              <AnimatedTitle
                as="h2"
                text="Empat status penanganan yang transparan"
                className="text-[24px] font-bold leading-8 tracking-tight text-ink sm:text-[28px]"
              />
              <p className="mt-1.5 text-[14px] text-body">
                Setiap tahapan laporan memiliki indikator status yang jelas di
                halaman riwayat.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STATUS_LIST.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <MotionCard
                    key={item.name}
                    delay={idx * 0.07}
                    className="flex flex-col justify-between rounded-xl border border-hairline bg-surface-container-lowest p-5"
                  >
                    <div>
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex rounded px-2.5 py-1 text-[12px] font-bold ${item.badgeClass}`}
                        >
                          {item.name}
                        </span>
                        <Icon className="h-4 w-4 text-muted" />
                      </div>
                      <p className="text-[14px] leading-relaxed text-body">
                        {item.desc}
                      </p>
                    </div>
                  </MotionCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* Kategori Kerusakan Fasilitas */}
        <section
          id="kategori"
          className="relative w-full scroll-mt-16 overflow-hidden bg-surface-alt py-14 sm:py-20"
        >
          <FloatingDoodles variant="section" />
          <div className="relative z-10 mx-auto max-w-[1229px] px-4 sm:px-gutter">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <AnimatedTitle
                as="h2"
                text="Kategori fasilitas yang dapat dilaporkan"
                className="text-[24px] font-bold leading-8 tracking-tight text-ink sm:text-[30px]"
              />
              <p className="mt-2 text-[14px] text-body sm:text-[15px]">
                Cakupan kendala sarana dan prasarana kampus yang langsung
                diteruskan ke tim pengelola terkait.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
              {facilityCategories.map((cat, idx) => {
                const Icon = cat.icon;
                return (
                  <MotionCard
                    key={cat.label}
                    delay={idx * 0.05}
                    className="flex items-start gap-4 rounded-xl border border-hairline bg-surface-container-lowest p-5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-accent-hover">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-bold text-ink">
                        {cat.label}
                      </h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-body">
                        {cat.desc}
                      </p>
                    </div>
                  </MotionCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ Ringkas */}
        <section
          id="faq"
          className="w-full scroll-mt-16 bg-surface-container-lowest py-14 sm:py-20"
        >
          <div className="mx-auto max-w-3xl px-4 sm:px-gutter">
            <div className="mb-8 text-center sm:mb-10">
              <AnimatedTitle
                as="h2"
                text="Pertanyaan yang sering diajukan"
                className="text-[24px] font-bold leading-8 tracking-tight text-ink sm:text-[30px]"
              />
              <p className="mt-2 text-[14px] text-body sm:text-[15px]">
                Informasi singkat mengenai proses pelaporan dan penanganan
                kendala di {siteConfig.appName}.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {FAQ_LIST.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.q}
                    className="overflow-hidden rounded-xl border border-hairline bg-surface-container-lowest"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenFaqIndex(isOpen ? -1 : idx)
                      }
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-alt/60 cursor-pointer"
                    >
                      <span className="text-[14px] font-semibold text-ink sm:text-[15px]">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-muted transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-primary" : ""
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: "easeOut" }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-hairline px-5 py-4 text-[13px] leading-relaxed text-body sm:text-[14px]">
                            {item.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="w-full bg-surface-alt py-14 text-center sm:py-20">
          <div className="mx-auto max-w-[1229px] px-4 sm:px-gutter">
            <MotionCard className="mx-auto max-w-2xl rounded-2xl border border-hairline bg-surface-container-lowest p-6 sm:p-10">
              <AnimatedTitle
                as="h2"
                text="Menemukan fasilitas rusak hari ini?"
                className="text-[24px] font-bold leading-8 tracking-tight text-ink sm:text-[28px]"
              />
              <p className="mx-auto mb-6 mt-2 max-w-xl text-[14px] leading-relaxed text-body">
                Masuk menggunakan akun Mahasiswa atau Admin untuk mulai
                melaporkan atau mengelola tiket kerusakan fasilitas kampus.
              </p>
              <Link
                to="/login"
                className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-primary-container px-8 text-[15px] font-medium text-on-primary transition-colors hover:bg-accent-hover sm:w-auto sm:text-[16px]"
              >
                <LogIn className="h-4 w-4" />
                Masuk ke {siteConfig.appName}
              </Link>
            </MotionCard>
          </div>
        </section>
      </main>

      <footer className="mt-auto w-full border-t border-hairline bg-surface-container-lowest py-8">
        <div className="mx-auto flex max-w-[1229px] flex-col items-center justify-between gap-4 px-4 text-center sm:px-gutter md:flex-row md:text-left">
          <div className="text-[14px] text-body">
            <span className="font-semibold text-ink">{siteConfig.appName}</span>{" "}
            - {siteConfig.tagline}
            <span className="mx-2 hidden text-muted sm:inline">•</span>
            <span className="mt-1 block text-[12px] text-muted sm:mt-0 sm:inline sm:text-[13px]">
              {siteConfig.copyright}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[14px] text-body sm:gap-6">
            {NAV_ITEMS.slice(1).map((item) => (
              <a
                key={item.id}
                href={item.target}
                onClick={(e) => handleNavClick(e, item)}
                className="transition-colors hover:text-ink"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#faq"
              onClick={(e) => {
                e.preventDefault();
                scrollTo("#faq");
              }}
              className="transition-colors hover:text-ink"
            >
              FAQ
            </a>
          </div>
        </div>
      </footer>

      {/* Floating Back to Top Button */}
      <AnimatePresence>
        {showBackToTop && !selectedAlur && (
          <motion.button
            type="button"
            aria-label="Kembali ke atas"
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              setActiveSection("beranda");
              scrollTo(0);
            }}
            className="fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-surface-container-lowest text-ink shadow-lg transition-colors hover:bg-primary hover:text-on-primary cursor-pointer"
          >
            <ArrowUp className="h-5 w-5" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Modal Detail Card Alur Kerja */}
      <AnimatePresence>
        {selectedAlur && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelectedAlur(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="alur-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col rounded-2xl border border-hairline bg-surface-container-lowest p-5 shadow-xl sm:p-7"
            >
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-hairline pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-ink">
                    {SelectedAlurIcon && (
                      <SelectedAlurIcon className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${selectedAlur.badgeClass}`}
                    >
                      {selectedAlur.badgeText}
                    </span>
                    <h3
                      id="alur-modal-title"
                      className="mt-1 text-[17px] font-bold text-ink sm:text-[20px]"
                    >
                      {selectedAlur.title}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAlur(null)}
                  aria-label="Tutup detail"
                  className="shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-surface-alt hover:text-ink cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 flex flex-1 flex-col gap-4 overflow-y-auto pr-0.5">
                <p className="text-[14px] leading-relaxed text-body">
                  {selectedAlur.detailIntro}
                </p>

                <div className="rounded-xl border border-hairline bg-surface-alt p-4">
                  <span className="mb-3 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Rincian Tahapan
                  </span>
                  <ol className="flex flex-col gap-2.5">
                    {selectedAlur.steps.map((stepText, index) => (
                      <li
                        key={stepText}
                        className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-on-primary">
                          {index + 1}
                        </span>
                        <span>{stepText}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex items-start gap-2.5 rounded-r-lg border-l-4 border-primary bg-surface-alt p-3.5 text-[12px] leading-relaxed text-body">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{selectedAlur.note}</span>
                </div>
              </div>

              <div className="mt-5 flex shrink-0 flex-col-reverse items-stretch justify-end gap-2.5 border-t border-hairline pt-4 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setSelectedAlur(null)}
                  className="h-[40px] rounded-full border border-hairline bg-surface-container-lowest px-4 text-[13px] font-medium text-ink transition-colors hover:bg-surface-alt sm:h-[38px] cursor-pointer"
                >
                  Tutup
                </button>
                <Link
                  to="/login"
                  onClick={() => setSelectedAlur(null)}
                  className="inline-flex h-[40px] items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-on-primary transition-colors hover:bg-accent-hover sm:h-[38px]"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Masuk ke {siteConfig.appName}</span>
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
