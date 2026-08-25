import type { CSSProperties } from "react";

// Style primitives repeated across sections, pages and overlays. Components
// spread these and override the few properties that actually differ, so the
// shared look (mono type, white-outlined headers, round translucent buttons,
// full-screen lightboxes) only has to be tuned in one place.

export const MONO_FONT = "Roboto Mono, monospace";

/** Round translucent button used for the floating page controls. */
export const circleButton: CSSProperties = {
  width: "48px",
  height: "48px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "50%",
  border: "1px solid rgba(255,255,255,0.35)",
  background: "rgba(0,0,0,0.5)",
  color: "white",
  cursor: "pointer",
  padding: 0,
  backdropFilter: "blur(4px)",
};

/** Full-viewport dimmed backdrop shared by the lightboxes and the FAQ modal. */
export const overlayBackdrop: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  background: "rgba(0,0,0,0.9)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "24px",
};

export const lightboxImage: CSSProperties = {
  maxWidth: "100%",
  maxHeight: "100%",
  objectFit: "contain",
};

/** Section wrapper that clips its decorative side word to its own height. */
export const sectionWrapper: CSSProperties = {
  position: "relative",
  width: "100%",
  overflow: "hidden",
  backgroundColor: "black",
};

/** Section wrapper for the text sections (no side word to clip). */
export const textSectionWrapper: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  backgroundColor: "black",
  color: "white",
  fontFamily: MONO_FONT,
  padding: "60px 30px",
};

/**
 * Decorative vertical word pinned to a section edge (`left`/`right` is set by
 * the caller). Reads bottom-to-top; black fill + 2px white outline.
 */
export const sideWord: CSSProperties = {
  position: "absolute",
  top: "50%",
  writingMode: "vertical-rl",
  transform: "translateY(-50%) rotate(180deg)",
  fontFamily: MONO_FONT,
  fontWeight: 700,
  textTransform: "uppercase",
  lineHeight: 1,
  // same size as the countdown numbers
  fontSize: "clamp(2rem, 12vw, 8rem)",
  color: "black",
  WebkitTextStroke: "2px white",
  whiteSpace: "nowrap",
  pointerEvents: "none",
};

/** Mobile replacement for `sideWord`: horizontal, centred, non-rotated. */
export const mobileSectionHeader: CSSProperties = {
  display: "block",
  boxSizing: "border-box",
  width: "100%",
  margin: "0 auto",
  padding: 0,
  textAlign: "center",
  fontFamily: MONO_FONT,
  fontWeight: 700,
  textTransform: "uppercase",
  lineHeight: 1,
  fontSize: "clamp(2.5rem, 13vw, 6rem)",
  color: "black",
  WebkitTextStroke: "1px white",
  whiteSpace: "nowrap",
};

/** Page shell of the standalone routes (/subir, /album): centred column. */
export const standalonePage: CSSProperties = {
  minHeight: "100vh",
  width: "100%",
  backgroundColor: "black",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  boxSizing: "border-box",
};

/** Caption under the standalone pages' brand header. */
export const brandSubtitle: CSSProperties = {
  color: "white",
  fontFamily: MONO_FONT,
  fontSize: "0.85rem",
  opacity: 0.7,
  marginTop: "12px",
};

export const mutedText: CSSProperties = {
  color: "rgba(255,255,255,0.6)",
  fontFamily: MONO_FONT,
  fontSize: "0.9rem",
};

// --- venue info blocks (repeated by the "Paradas" section and the footer) ---

export const venueStyles: Record<string, CSSProperties> = {
  block: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    fontSize: "0.9rem",
    lineHeight: 1.4,
  },
  time: {
    fontSize: "1rem",
  },
  name: {
    fontWeight: 700,
    fontSize: "1.05rem",
  },
  address: {
    color: "#7c7c7c",
  },
  text: {
    margin: 0,
    color: "#cfcfcf",
  },
  link: {
    color: "#4a90e2",
    textDecoration: "none",
    fontWeight: 700,
    width: "fit-content",
  },
};

/** Grid holding the venue blocks (same columns in both places they appear). */
export const venueGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "24px",
  alignItems: "stretch",
};

/** Full-width note below the venue blocks; same treatment as the venue names. */
export const busNote: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  marginTop: "40px",
  textAlign: "center",
  fontWeight: 700,
  fontSize: "1.05rem",
  lineHeight: 1.4,
};
