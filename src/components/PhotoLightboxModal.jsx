import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";

/**
 * Full-screen blurred lightbox modal for inspecting report evidence photos.
 */
export default function PhotoLightboxModal({ photo, onClose }) {
  useEffect(() => {
    if (!photo) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [photo, onClose]);

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-2xl w-full rounded-2xl bg-surface-container-lowest border border-hairline p-3 sm:p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-hairline">
              <span className="text-[13px] font-medium text-ink truncate">
                {photo.name}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pratinjau foto"
                className="p-1 rounded-lg text-muted hover:text-ink hover:bg-surface-alt cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={photo.url}
              alt={photo.name}
              referrerPolicy="no-referrer"
              className="w-full max-h-[75dvh] object-contain rounded-lg bg-surface-alt"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
