import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { API_BASE } from "./api";
import type { Photo } from "./api";
import BackToHome from "../nav/BackToHome";
import { useBreakpoint } from "../../hooks/useBreakpoint";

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

  // One-shot fetch of all approved photos (already sorted newest-first by the
  // API; re-sorted here defensively). No polling.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/gallery/photos`);
        if (!res.ok) throw new Error(`photos responded ${res.status}`);
        const data = await res.json();
        const list: Photo[] = Array.isArray(data.photos) ? data.photos : [];
        list.sort(
          (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
        );
        if (!cancelled) setPhotos(list);
      } catch (err) {
        console.error("Failed to load the album", err);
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

  // Close with Escape, navigate with the arrow keys.
  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      else if (e.key === "ArrowLeft") showPrev();
      else if (e.key === "ArrowRight") showNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, showPrev, showNext]);

  const visible = photos.slice(0, visibleCount);

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <span style={styles.brandWhite}>BODAMJ</span>
        <span style={styles.brandTrans}>RODRIGO</span>
      </header>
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
        <div
          style={styles.lightbox}
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
        >
          <img
            src={photos[lightbox].url}
            alt=""
            style={styles.lightboxImg}
            onClick={(e) => e.stopPropagation()}
          />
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
        </div>
      )}

      <BackToHome />
    </main>
  );
};

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    width: "100%",
    backgroundColor: "black",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    boxSizing: "border-box",
    padding: "48px 16px 64px",
  },
  header: {
    display: "flex",
    alignItems: "baseline",
    gap: "2px",
    fontFamily: "Roboto Mono, monospace",
    fontWeight: 700,
    fontSize: "1.6rem",
    lineHeight: 1,
  },
  brandWhite: { color: "white" },
  brandTrans: { color: "transparent", WebkitTextStroke: "1px white" },
  subtitle: {
    color: "white",
    fontFamily: "Roboto Mono, monospace",
    fontSize: "0.85rem",
    opacity: 0.7,
    marginTop: "12px",
    marginBottom: "24px",
  },
  muted: {
    color: "rgba(255,255,255,0.6)",
    fontFamily: "Roboto Mono, monospace",
    fontSize: "0.9rem",
  },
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
    cursor: "default",
  },
  navButton: {
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    width: "48px",
    height: "48px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.35)",
    backgroundColor: "rgba(0,0,0,0.5)",
    color: "white",
    fontFamily: "Roboto Mono, monospace",
    fontSize: "1.8rem",
    lineHeight: 1,
    cursor: "pointer",
    padding: 0,
    backdropFilter: "blur(4px)",
  },
  counter: {
    position: "absolute",
    bottom: "16px",
    left: "50%",
    transform: "translateX(-50%)",
    color: "rgba(255,255,255,0.75)",
    fontFamily: "Roboto Mono, monospace",
    fontSize: "0.8rem",
  },
};

export default AlbumPage;
