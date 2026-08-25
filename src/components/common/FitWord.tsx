import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

// Scales a single-line word so it exactly fills the width of its parent block.
// Monospace scaling is linear, so one measurement (current font * available /
// natural width) lands on the right size; a ResizeObserver keeps it in sync.
const FitWord = ({ text }: { text: string }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [fontPx, setFontPx] = useState(16);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const el = textRef.current;
    if (!wrap || !el) return;
    const update = () => {
      const available = wrap.clientWidth;
      const natural = el.scrollWidth;
      const current = parseFloat(getComputedStyle(el).fontSize);
      if (available > 0 && natural > 0) {
        setFontPx((current * available) / natural);
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [text]);

  return (
    <div ref={wrapRef} style={styles.block}>
      <span ref={textRef} style={{ ...styles.word, fontSize: fontPx }}>
        {text}
      </span>
    </div>
  );
};

const styles: Record<string, CSSProperties> = {
  block: {
    // no horizontal padding so the word can span the full block width
    display: "flex",
    alignItems: "center",
    width: "100%",
  },
  word: {
    // natural (shrink-to-fit) width so scrollWidth measures the text, not the
    // block; FitWord scales fontSize until this equals the block width
    whiteSpace: "nowrap",
    fontWeight: 700,
    textTransform: "uppercase",
    lineHeight: 1,
    // black fill + 2px white outline (matching the other non-mobile headers)
    color: "black",
    WebkitTextStroke: "2px white",
  },
};

export default FitWord;
