import { useLayoutEffect, useRef, useState } from "react";

export type ElementSize = { width: number; height: number };

/**
 * Measures an element's box with a ResizeObserver. Used by the decorative
 * vertical side words, whose size scales with the viewport and drives the
 * section height and the content offset.
 */
export function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<ElementSize>({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setSize({ width: r.width, height: r.height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { ref, size };
}
