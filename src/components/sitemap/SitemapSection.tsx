import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useBreakpoint } from "../../hooks/useBreakpoint";

// Image served from /public.
const SITEMAP_IMAGE = "/rect1171.jpg";

// Scales a single-line word so it exactly fills the width of its parent block.
// Same technique as TransportInfoSection's FitWord: monospace scaling is
// linear, so one measurement lands on the right size.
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
    <div ref={wrapRef} style={styles.introBlock}>
      <span ref={textRef} style={{ ...styles.introWord, fontSize: fontPx }}>
        {text}
      </span>
    </div>
  );
};

// SITEMAP section: full-width image with a lightbox, styled after the
// neighbouring sections (same wrapper spacing and title treatment).
const SitemapSection = () => {
  const isMobile = useBreakpoint() === "mobile";
  const [lightbox, setLightbox] = useState(false);

  // Close the lightbox with Escape.
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  return (
    <section
      style={
        isMobile
          ? { ...styles.wrapper, padding: "30px 0 60px" }
          : styles.wrapper
      }
    >
      {isMobile ? (
        <div style={styles.headerMobile}>Sitemap</div>
      ) : (
        <FitWord text="Sitemap" />
      )}

      <button
        type="button"
        style={
          isMobile ? { ...styles.imageButton, padding: "0" } : styles.imageButton
        }
        onClick={() => setLightbox(true)}
        aria-label="Ampliar sitemap"
      >
        <img
          src={SITEMAP_IMAGE}
          alt="Sitemap"
          loading="lazy"
          decoding="async"
          style={styles.img}
        />
      </button>

      {lightbox && (
        <div
          style={styles.lightbox}
          onClick={() => setLightbox(false)}
          role="dialog"
          aria-modal="true"
        >
          <img src={SITEMAP_IMAGE} alt="Sitemap" style={styles.lightboxImg} />
        </div>
      )}
    </section>
  );
};

const styles: Record<string, CSSProperties> = {
  wrapper: {
    width: "100%",
    boxSizing: "border-box",
    backgroundColor: "black",
    color: "white",
    fontFamily: "Roboto Mono, monospace",
    padding: "60px 30px",
  },
  // Mobile heading: same sizing as the LINEUP / TRANSPORTE / PARADAS headers.
  headerMobile: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: "0 12px",
    textAlign: "center",
    fontFamily: "Roboto Mono, monospace",
    fontWeight: 700,
    textTransform: "uppercase",
    lineHeight: 1,
    fontSize: "clamp(2.5rem, 13vw, 6rem)",
    color: "black",
    WebkitTextStroke: "1px white",
    whiteSpace: "nowrap",
  },
  introBlock: {
    display: "flex",
    alignItems: "center",
    width: "100%",
  },
  introWord: {
    whiteSpace: "nowrap",
    fontWeight: 700,
    textTransform: "uppercase",
    lineHeight: 1,
    // black fill + 2px white outline (matching the other non-mobile headers)
    color: "black",
    WebkitTextStroke: "2px white",
  },
  imageButton: {
    display: "block",
    width: "100%",
    marginTop: "24px",
    padding: 0,
    border: "none",
    background: "#111",
    borderRadius: "6px",
    overflow: "hidden",
    cursor: "zoom-in",
  },
  img: {
    width: "100%",
    height: "auto",
    display: "block",
  },
  lightbox: {
    position: "fixed",
    inset: 0,
    zIndex: 1000,
    background: "rgba(0,0,0,0.9)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    cursor: "zoom-out",
  },
  lightboxImg: {
    maxWidth: "100%",
    maxHeight: "100%",
    objectFit: "contain",
    borderRadius: "6px",
  },
};

export default SitemapSection;
