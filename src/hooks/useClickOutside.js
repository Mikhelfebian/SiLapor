import { useEffect, useRef } from "react";

/**
 * Menutup elemen dropdown/popover ketika user mengklik di luar elemen target
 * atau menekan tombol Escape saat elemen sedang aktif.
 */
export function useClickOutside(ref, active, onClose) {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active) return;

    function handleMouseDown(event) {
      if (ref.current && !ref.current.contains(event.target)) {
        onCloseRef.current?.();
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onCloseRef.current?.();
      }
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [ref, active]);
}
