import { useEffect } from "react";

/**
 * Calls `onEscape` when Escape is pressed, but only while `active`.
 * Shared by every dismissable overlay (lightboxes, modals, the nav menu).
 */
export function useEscapeKey(active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onEscape();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onEscape]);
}
