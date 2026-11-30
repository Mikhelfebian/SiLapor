import { Navigate } from "react-router-dom";
import { useApp } from "../context/useApp";

/**
 * Guards portal routes by server-verified login status and role.
 */
export default function ProtectedRoute({ allowedRole, children }) {
  const { user, isSupabaseConfigured, isLoadingDb } = useApp();

  if (isSupabaseConfigured && isLoadingDb) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface text-body text-sm">
        Memverifikasi sesi...
      </div>
    );
  }

  if (!user.isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    const fallback =
      user.role === "admin" ? "/admin/laporan" : "/mahasiswa/lapor";
    return <Navigate to={fallback} replace />;
  }

  return children;
}
