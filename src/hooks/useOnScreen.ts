import { useEffect, useState } from "react";
import type { RefObject } from "react";

/**
 * Tracks whether the referenced element intersects the viewport. Used to pause
 * expensive work (the WebGL loop, the gallery polling) while off screen.
 */
export function useOnScreen(
  ref: RefObject<HTMLElement | null>,
  options?: IntersectionObserverInit,
) {
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { threshold: 0, ...options },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, options]);

  return onScreen;
}
