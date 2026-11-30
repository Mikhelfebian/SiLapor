import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  X,
} from "lucide-react";
import MotionCard from "./MotionCard";
import { useApp } from "../context/useApp";

function PasswordField({ id, label, value, onChange, show, onToggleShow, placeholder }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[14px] font-medium text-ink">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type={show ? "text" : "password"}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg bg-surface-container-lowest border border-hairline pl-3.5 pr-10 py-2.5 text-[14px] text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />
        <button
          type="button"
          onClick={onToggleShow}
          aria-label={show ? "Sembunyikan password" : "Lihat password"}
          className="absolute right-2.5 p-1 text-body hover:text-ink cursor-pointer"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

/**
 * Reusable password update form for both Mahasiswa and Admin profile pages.
 */
export default function ChangePasswordCard({ role }) {
  const { user, accounts, changeOwnPassword } = useApp();
  const activeAccount = accounts.find((acc) => acc.role === role);
  const displayUsername =
    role === "mahasiswa"
      ? user.username || user.nim || activeAccount?.username || "-"
      : activeAccount?.username || user.username || "admin";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (newPassword.trim() !== confirmPassword.trim()) {
      setErrorMsg("Konfirmasi password baru tidak cocok.");
      return;
    }

    const result = await changeOwnPassword(role, currentPassword, newPassword);
    if (!result.ok) {
      setErrorMsg(result.message);
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setSuccessMsg(result.message);
  };

  return (
    <MotionCard
      as="section"
      immediate
      delay={0.08}
      hover={false}
      className="w-full rounded-xl bg-surface-container-lowest border border-hairline p-6 sm:p-7 flex flex-col gap-5"
    >
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-hairline">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-surface-alt text-primary flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-[17px] font-bold text-ink">
              Keamanan Akun &amp; Ubah Password
            </h2>
            <p className="text-[12px] text-body">
              Username / NIM login:{" "}
              <span className="font-mono font-semibold text-ink">
                {displayUsername}
              </span>
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start justify-between gap-2.5 px-3.5 py-2.5 rounded-lg bg-error-container text-on-error-container text-[13px]">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg("")}
            className="cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg bg-badge-resolved-bg text-badge-resolved-text text-[13px] font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg("")}
            className="cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <PasswordField
          id={`${role}-current-pw`}
          label="Password Saat Ini"
          value={currentPassword}
          onChange={setCurrentPassword}
          show={showCurrent}
          onToggleShow={() => setShowCurrent(!showCurrent)}
          placeholder="Masukkan password saat ini"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <PasswordField
            id={`${role}-new-pw`}
            label="Password Baru"
            value={newPassword}
            onChange={setNewPassword}
            show={showNew}
            onToggleShow={() => setShowNew(!showNew)}
            placeholder="Minimal 6 karakter"
          />
          <PasswordField
            id={`${role}-confirm-pw`}
            label="Konfirmasi Password Baru"
            value={confirmPassword}
            onChange={setConfirmPassword}
            show={showConfirm}
            onToggleShow={() => setShowConfirm(!showConfirm)}
            placeholder="Ulangi password baru"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="h-[40px] sm:h-[38px] w-full sm:w-auto px-5 rounded-lg bg-ink hover:bg-ink/90 text-on-primary text-[14px] font-medium transition-colors cursor-pointer"
          >
            Perbarui Password
          </button>
        </div>
      </form>
    </MotionCard>
  );
}
