import { Component } from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

/**
 * Menangkap error runtime maupun kegagalan memuat chunk lazy-route
 * agar aplikasi menampilkan fallback UI yang ramah pengguna.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.assign("/");
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-surface-container-lowest border border-hairline shadow-lg p-6 sm:p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold text-ink mb-2">
              Terjadi Gangguan Tampilan
            </h1>
            <p className="text-sm text-body leading-relaxed mb-6">
              Halaman gagal dimuat atau mengalami kendala tak terduga. Muat ulang
              halaman atau kembali ke beranda untuk melanjutkan.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:opacity-95 transition-opacity cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Muat Ulang
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-hairline bg-surface-container-lowest text-ink text-sm font-medium hover:bg-surface-container transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Ke Beranda
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
