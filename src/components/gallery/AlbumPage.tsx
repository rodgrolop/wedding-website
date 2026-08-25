import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { fetchPhotos } from "./api";
import type { Photo } from "./api";
import BackToHome from "../nav/BackToHome";
import BrandHeader from "../common/BrandHeader";
import Lightbox from "../common/Lightbox";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import {
  MONO_FONT,
  brandSubtitle,
  circleButton,
  mutedText,
  standalonePage,
} from "../../sharedStyles";

// How many tiles to reveal per batch. The IntersectionObserver keeps requesting
// batches while the bottom sentinel is in view, so the first load auto-fills a
// bit more than the viewport and subsequent batches come in as you scroll.
const BATCH = 24;

// Standalone "full album" served at /album. Unlike the projected gallery it
// shows EVERY approved photo, newest first, with no polling and lazy loading.
const AlbumPage = () => {
  const isMobile = useBreakpoint() === "mobile";
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [visibleCount, setVisibleCount] = useState(BATCH);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  // Lightbox holds the INDEX into `photos` (not the url) so prev/next can
  // step through the full album, wrapping at both ends.
  const [lightbox, setLightbox] = useState<number | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // One-shot fetch of all approved photos, newest first. No polling.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await fetchPhotos();
        if (!cancelled) setPhotos(list);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Reveal more tiles while the sentinel is near the viewport. Re-observing on
  // every visibleCount change fires a fresh initial callback, so if the grid is
  // still shorter than the screen it keeps loading until the sentinel is pushed
  // off-screen — then it only fires again on scroll.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || visibleCount >= photos.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((c) => Math.min(c + BATCH, photos.length));
        }
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visibleCount, photos.length]);

  const showPrev = useCallback(() => {
    setLightbox((i) =>
      i === null ? i : (i - 1 + photos.length) % photos.length,
    );
  }, [photos.length]);

  const showNext = useCallback(() => {
    setLightbox((i) => (i === null ? i : (i + 1) % photos.length));
  }, [photos.length]);

  // Navigate with the arrow keys (Escape is handled by the Lightbox itself).
  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") showPrev();
      else if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, showPrev, showNext]);

  const visible = photos.slice(0, visibleCount);

  return (
    <main style={styles.page}>
      <BrandHeader />
      <p style={styles.subtitle}>
        Álbum completo · {photos.length}{" "}
        {photos.length === 1 ? "foto" : "fotos"}
      </p>

      {loading && <p style={styles.muted}>Cargando…</p>}
      {!loading && error && (
        <p style={styles.muted}>No se pudieron cargar las fotos.</p>
      )}
      {!loading && !error && photos.length === 0 && (
        <p style={styles.muted}>Aún no hay fotos publicadas.</p>
      )}

      <div
        style={{
          ...styles.grid,
          gridTemplateColumns: isMobile
            ? "repeat(auto-fill, minmax(110px, 1fr))"
            : "repeat(auto-fill, minmax(200px, 1fr))",
        }}
      >
        {visible.map((p, i) => (
          <button
            key={p.key}
            type="button"
            style={styles.cell}
            onClick={() => setLightbox(i)}
          >
            <img
              src={p.url}
              alt=""
              loading="lazy"
              decoding="async"
              style={styles.img}
            />
          </button>
        ))}
      </div>

      {/* Bottom sentinel: watched to pull the next batch. */}
      <div ref={sentinelRef} style={styles.sentinel} aria-hidden />

      {lightbox !== null && photos[lightbox] && (
        <Lightbox
          src={photos[lightbox].url}
          onClose={() => setLightbox(null)}
          imageStyle={styles.lightboxImg}
          closeOnImageClick={false}
        >
          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto anterior"
                style={{ ...styles.navButton, left: "12px" }}
                onClick={(e) => {
                  e.stopPropagation();
                  showPrev();
                }}
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Foto siguiente"
                style={{ ...styles.navButton, right: "12px" }}
                onClick={(e) => {
                  e.stopPropagation();
                  showNext();
                }}
              >
                ›
              </button>
              <span style={styles.counter}>
                {lightbox + 1} / {photos.length}
              </span>
            </>
          )}
        </Lightbox>
      )}

      <BackToHome />
    </main>
  );
};

const styles: Record<string, CSSProperties> = {
  page: { ...standalonePage, padding: "48px 16px 64px" },
  subtitle: { ...brandSubtitle, marginBottom: "24px" },
  muted: mutedText,
  grid: {
    display: "grid",
    gap: "6px",
    width: "100%",
    maxWidth: "1280px",
  },
  cell: {
    padding: 0,
    border: "none",
    background: "#111",
    borderRadius: "4px",
    overflow: "hidden",
    cursor: "pointer",
    minWidth: 0,
  },
  img: {
    width: "100%",
    aspectRatio: "1 / 1",
    objectFit: "cover",
    display: "block",
  },
  sentinel: {
    width: "100%",
    height: "1px",
  },
  lightboxImg: {
    cursor: "default",
  },
  navButton: {
    ...circleButton,
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    fontFamily: MONO_FONT,
    fontSize: "1.8rem",
    lineHeight: 1,
  },
  counter: {
    position: "absolute",
    bottom: "16px",
    left: "50%",
    transform: "translateX(-50%)",
    color: "rgba(255,255,255,0.75)",
    fontFamily: MONO_FONT,
    fontSize: "0.8rem",
  },
};

export default AlbumPage;
