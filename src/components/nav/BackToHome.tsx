import type { CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { useFullscreen } from "../../hooks/useFullscreen";
import { circleButton } from "../../sharedStyles";

// Discreet floating button shown on the standalone routes (/subir, /galeria,
// /admin) to return to the home page. It hides itself whenever the browser is
// in fullscreen (e.g. the projected gallery) so it never overlays the screen.
const BackToHome = () => {
  const navigate = useNavigate();
  const { isFullscreen } = useFullscreen();

  if (isFullscreen) return null;

  return (
    <button
      type="button"
      onClick={() => navigate("/")}
      style={styles.fab}
      aria-label="Volver al inicio"
      title="Volver al inicio"
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 11.5 12 4l9 7.5" />
        <path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9" />
      </svg>
    </button>
  );
};

const styles: Record<string, CSSProperties> = {
  fab: {
    ...circleButton,
    position: "fixed",
    left: "16px",
    bottom: "16px",
    zIndex: 50,
  },
};

export default BackToHome;
