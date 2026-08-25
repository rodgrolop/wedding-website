import { useState } from "react";
import type { CSSProperties } from "react";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import FitWord from "../common/FitWord";
import Lightbox from "../common/Lightbox";
import { mobileSectionHeader, textSectionWrapper } from "../../sharedStyles";

// Image served from /public.
const SITEMAP_IMAGE = "/rect1171.jpg";

// SITEMAP section: full-width image with a lightbox, styled after the
// neighbouring sections (same wrapper spacing and title treatment).
const SitemapSection = () => {
  const isMobile = useBreakpoint() === "mobile";
  const [lightbox, setLightbox] = useState(false);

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
        <Lightbox
          src={SITEMAP_IMAGE}
          alt="Sitemap"
          onClose={() => setLightbox(false)}
          imageStyle={styles.lightboxImg}
        />
      )}
    </section>
  );
};

const styles: Record<string, CSSProperties> = {
  wrapper: textSectionWrapper,
  // Mobile heading: same sizing as the LINEUP / TRANSPORTE / PARADAS headers.
  headerMobile: { ...mobileSectionHeader, padding: "0 12px" },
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
  lightboxImg: {
    borderRadius: "6px",
  },
};

export default SitemapSection;
