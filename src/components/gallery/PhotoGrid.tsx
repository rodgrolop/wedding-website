import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { API_BASE } from "./api";
import type { Photo } from "./api";
import { SEEN_KEY, FEATURED_KEY, loadSet, saveSet } from "./galleryRotation";
import { useBreakpoint } from "../../hooks/useBreakpoint";

const POLL_MS = 15000;

// Fixed, no-scroll mosaic dimensions. Grid columns are UNITS, not visual
// columns: on desktop the 12-unit grid renders 8 visual columns of 1.5 units
// each (smallColSpan 3 = 1.5 visual columns) with the featured tile at
// 6 units x 2 rows (= 3 visual columns x 2 rows).
const GRID = {
  mobile: {
    cols: 3,
    rows: 4,
    featuredColSpan: 2,
    featuredRowSpan: 2,
    smallColSpan: 1,
  },
  other: {
    cols: 12,
    rows: 3,
    featuredColSpan: 6,
    featuredRowSpan: 2,
    smallColSpan: 3,
  },
} as const;

type Selection = { featured: Photo | null; smalls: Photo[] };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Crossfades between images when `src` changes so poll refreshes swap smoothly
// instead of blinking. Each new src is stacked on top at opacity 0, faded in
// once it has loaded, and the layers beneath are dropped when the fade ends
// (so the old photo stays visible underneath during the transition).
type CrossfadeLayer = { id: number; src: string; visible: boolean };

function CrossfadeImage({ src, eager }: { src: string; eager?: boolean }) {
  const [layers, setLayers] = useState<CrossfadeLayer[]>(() => [
    { id: 0, src, visible: true },
  ]);
  const nextId = useRef(1);

  // Push a new layer whenever the src changes (skip if it's already on top).
  useEffect(() => {
    setLayers((prev) => {
      if (prev.length && prev[prev.length - 1].src === src) return prev;
      return [...prev, { id: nextId.current++, src, visible: false }];
    });
  }, [src]);

  // Reveal a layer once its image has decoded so we never fade into a blank.
  // Idempotent: if it's already visible, return the SAME array so React bails
  // out. The ref callback below fires on every render, so without this guard a
  // cached (already-complete) image would loop setState forever (React #185).
  const reveal = (id: number) =>
    setLayers((prev) => {
      const layer = prev.find((l) => l.id === id);
      if (!layer || layer.visible) return prev;
      return prev.map((l) => (l.id === id ? { ...l, visible: true } : l));
    });

  // Cached images may already be complete before onLoad can attach, so this
  // ref check covers that case (onLoad handles the network path).
  const checkComplete = (id: number) => (img: HTMLImageElement | null) => {
    if (img && img.complete && img.naturalWidth > 0) reveal(id);
  };

  // After the top layer has finished fading in, drop everything beneath it.
  const handleTransitionEnd = (id: number) =>
    setLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      return idx <= 0 ? prev : prev.slice(idx);
    });

  return (
    <div style={styles.crossfadeWrap}>
      {layers.map((l) => (
        <img
          key={l.id}
          ref={checkComplete(l.id)}
          src={l.src}
          alt=""
          loading={eager ? "eager" : "lazy"}
          onLoad={() => reveal(l.id)}
          onTransitionEnd={() => handleTransitionEnd(l.id)}
          style={{ ...styles.crossfadeImg, opacity: l.visible ? 1 : 0 }}
        />
      ))}
    </div>
  );
}

// Shimmer animation for the initial-load skeleton tiles. Injected once via a
// <style> tag since inline styles can't declare @keyframes.
const SKELETON_CSS = `
@keyframes gallery-skeleton-shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
.gallery-skeleton-cell {
  background: linear-gradient(
    90deg,
    #111 25%,
    #1d1d1d 37%,
    #111 63%
  );
  background-size: 200% 100%;
  animation: gallery-skeleton-shimmer 1.4s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  .gallery-skeleton-cell { animation: none; }
}
`;

const PhotoGrid = () => {
  const bp = useBreakpoint();
  const { cols, rows, featuredColSpan, featuredRowSpan, smallColSpan } =
    bp === "mobile" ? GRID.mobile : GRID.other;
  // total photos = 1 featured + however many smalls fit in the remaining units
  const smallCount =
    (cols * rows - featuredColSpan * featuredRowSpan) / smallColSpan;

  const [selection, setSelection] = useState<Selection>({
    featured: null,
    smalls: [],
  });
  const [loaded, setLoaded] = useState(false);
  const [hasPhotos, setHasPhotos] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [active, setActive] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);
  const seenRef = useRef<Set<string>>(loadSet(SEEN_KEY));
  const featuredRef = useRef<Set<string>>(loadSet(FEATURED_KEY));
  const lastPhotos = useRef<Photo[]>([]);

  // Pick the display set from `photos`, prioritising unfeatured (big) and
  // unseen (smalls), then record what we showed so next cycle rotates on.
  const select = useCallback(
    (photos: Photo[]) => {
      if (!photos.length) {
        setSelection({ featured: null, smalls: [] });
        return;
      }
      const unfeatured = photos.filter((p) => !featuredRef.current.has(p.key));
      const featuredPool = unfeatured.length ? unfeatured : photos;
      const featured = shuffle(featuredPool)[0] ?? null;

      const rest = photos.filter((p) => !featured || p.key !== featured.key);
      const unseen = rest.filter((p) => !seenRef.current.has(p.key));
      const seen = rest.filter((p) => seenRef.current.has(p.key));
      const smalls = [...shuffle(unseen), ...shuffle(seen)].slice(
        0,
        smallCount,
      );

      // record and persist
      if (featured) {
        featuredRef.current.add(featured.key);
        seenRef.current.add(featured.key);
      }
      smalls.forEach((p) => seenRef.current.add(p.key));
      saveSet(FEATURED_KEY, featuredRef.current);
      saveSet(SEEN_KEY, seenRef.current);

      setSelection({ featured, smalls });
    },
    [smallCount],
  );

  const fetchPhotos = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/gallery/photos`);
      if (!res.ok) throw new Error(`photos responded ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data.photos)) {
        throw new Error("photos response has no `photos` array");
      }
      if (mounted.current) {
        lastPhotos.current = data.photos;
        setHasPhotos(data.photos.length > 0);
        select(data.photos);
      }
    } catch (err) {
      // Keep whatever is on screen (this polls, so a transient failure fixes
      // itself on the next tick), but never fail invisibly.
      console.warn("Gallery refresh failed", err);
    } finally {
      if (mounted.current) setLoaded(true);
    }
  }, [select]);

  // Only poll while the mosaic is on screen: an IntersectionObserver flips
  // `active`, so scrolling the gallery out of view stops network requests.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (!active) return () => undefined;
    // False positive: fetchPhotos is async, so its setState calls run AFTER the
    // awaited fetch (a later microtask), never synchronously in this effect body,
    // so no cascading render occurs.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPhotos();
    const id = window.setInterval(fetchPhotos, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") fetchPhotos();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [active, fetchPhotos]);

  useEffect(() => {
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  // React to a reset triggered from another tab (e.g. /admin) in the same
  // browser: reload the (now-cleared) sets and re-pick from the current photos.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === SEEN_KEY || e.key === FEATURED_KEY) {
        seenRef.current = loadSet(SEEN_KEY);
        featuredRef.current = loadSet(FEATURED_KEY);
        select(lastPhotos.current);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [select]);

  const gridStyle: CSSProperties = {
    ...styles.grid,
    gridTemplateColumns: `repeat(${cols}, 1fr)`,
    gridTemplateRows: `repeat(${rows}, 1fr)`,
  };
  const featuredStyle: CSSProperties = {
    gridColumn: `span ${featuredColSpan}`,
    gridRow: `span ${featuredRowSpan}`,
  };
  const smallStyle: CSSProperties = {
    gridColumn: `span ${smallColSpan}`,
  };

  return (
    <div ref={rootRef} style={styles.root}>
      <style>{SKELETON_CSS}</style>
      {/* Skeleton mosaic: shown ONLY during the very first fetch (!loaded).
          Poll refreshes keep `loaded` true, so they just swap the content. */}
      {!loaded && (
        <div style={gridStyle} aria-hidden>
          <div
            className="gallery-skeleton-cell"
            style={{ ...styles.cell, ...featuredStyle }}
          />
          {Array.from({ length: smallCount }).map((_, i) => (
            <div
              key={i}
              className="gallery-skeleton-cell"
              style={{ ...styles.cell, ...smallStyle }}
            />
          ))}
        </div>
      )}

      {loaded && !hasPhotos && (
        <div style={styles.empty}>Aún no hay fotos. ¡Sé el primero!</div>
      )}

      {hasPhotos && (
        <div style={gridStyle}>
          {/* Cells are keyed by POSITION (not photo key) so the button DOM stays
              mounted across polls and CrossfadeImage can transition in place. */}
          {selection.featured && (
            <button
              key="featured"
              type="button"
              style={{ ...styles.cell, ...featuredStyle }}
              onClick={() => setLightbox(selection.featured?.url ?? null)}
            >
              <CrossfadeImage src={selection.featured.url} eager />
            </button>
          )}
          {selection.smalls.map((p, i) => (
            <button
              key={`slot-${i}`}
              type="button"
              style={{ ...styles.cell, ...smallStyle }}
              onClick={() => setLightbox(p.url)}
            >
              <CrossfadeImage src={p.url} />
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div
          style={styles.lightbox}
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
        >
          <img src={lightbox} alt="" style={styles.lightboxImg} />
        </div>
      )}
    </div>
  );
};

const styles: Record<string, CSSProperties> = {
  root: {
    position: "relative",
    width: "100%",
    height: "100%",
    boxSizing: "border-box",
    padding: "8px",
    overflow: "hidden",
  },
  grid: {
    display: "grid",
    gridAutoFlow: "row dense",
    gap: "8px",
    width: "100%",
    height: "100%",
  },
  cell: {
    padding: 0,
    border: "none",
    background: "#111",
    borderRadius: "6px",
    overflow: "hidden",
    cursor: "pointer",
    minWidth: 0,
    minHeight: 0,
  },
  img: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },
  // Crossfade container: fills the cell; each image layer is absolutely stacked.
  crossfadeWrap: {
    position: "relative",
    width: "100%",
    height: "100%",
  },
  crossfadeImg: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
    transition: "opacity 600ms ease",
  },
  empty: {
    color: "rgba(255,255,255,0.6)",
    fontFamily: "Roboto Mono, monospace",
    fontSize: "0.85rem",
    textAlign: "center",
    padding: "40px 16px",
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

export default PhotoGrid;
