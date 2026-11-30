import { lazy, Suspense, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { MotionConfig } from "motion/react";
import { AppProvider } from "./context/AppContext";
import { ScrollTrigger } from "./lib/gsap";
import { initSmoothScroll, scrollTo } from "./lib/smoothScroll";
import ErrorBoundary from "./components/ErrorBoundary";
import ProtectedRoute from "./components/ProtectedRoute";
import LandingPage from "./pages/LandingPage";

const LoginPage = lazy(() => import("./pages/LoginPage"));
const BuatLaporanPage = lazy(() => import("./pages/BuatLaporanPage"));
const RiwayatLaporanPage = lazy(() => import("./pages/RiwayatLaporanPage"));
const ProfilPage = lazy(() => import("./pages/ProfilPage"));
const AdminLaporanPage = lazy(() => import("./pages/admin/AdminLaporanPage"));
const AdminInventarisPage = lazy(() =>
  import("./pages/admin/AdminInventarisPage")
);
const AdminAnalitikPage = lazy(() => import("./pages/admin/AdminAnalitikPage"));
const AdminPengaturanPage = lazy(() =>
  import("./pages/admin/AdminPengaturanPage")
);
const AdminProfilPage = lazy(() => import("./pages/admin/AdminProfilPage"));

function PageLoader() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="flex items-center gap-3 text-[14px] font-medium text-body">
        <span className="h-5 w-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <span>Memuat halaman...</span>
      </div>
    </div>
  );
}

function SmoothScrollManager() {
  const { pathname } = useLocation();

  useEffect(() => {
    const cleanup = initSmoothScroll();
    return cleanup;
  }, []);

  useEffect(() => {
    scrollTo(0, { immediate: true });
    const timer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 80);
    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <SmoothScrollManager />
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />

              {/* Portal Mahasiswa */}
              <Route
                path="/mahasiswa"
                element={
                  <ProtectedRoute allowedRole="mahasiswa">
                    <Navigate to="/mahasiswa/lapor" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mahasiswa/lapor"
                element={
                  <ProtectedRoute allowedRole="mahasiswa">
                    <BuatLaporanPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mahasiswa/riwayat"
                element={
                  <ProtectedRoute allowedRole="mahasiswa">
                    <RiwayatLaporanPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mahasiswa/profil"
                element={
                  <ProtectedRoute allowedRole="mahasiswa">
                    <ProfilPage />
                  </ProtectedRoute>
                }
              />

              {/* Panel Admin Sarpras */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <Navigate to="/admin/laporan" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/laporan"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminLaporanPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/inventaris"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminInventarisPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/analitik"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminAnalitikPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/pengaturan"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminPengaturanPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/profil"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminProfilPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}
