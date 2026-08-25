import type { CSSProperties, ReactNode } from "react";
import { useEscapeKey } from "../../hooks/useEscapeKey";
import { lightboxImage, overlayBackdrop } from "../../sharedStyles";

interface LightboxProps {
  src: string;
  alt?: string;
  onClose: () => void;
  /** Extra image styles (border radius, cursor, …). */
  imageStyle?: CSSProperties;
  /** When false, clicks on the image itself don't close the lightbox. */
  closeOnImageClick?: boolean;
  /** Overlaid extras such as prev/next arrows or a counter. */
  children?: ReactNode;
}

// Full-screen photo overlay: dimmed backdrop, contained image, closes on a
// backdrop click or Escape. Only mounted while a photo is open.
const Lightbox = ({
  src,
  alt = "",
  onClose,
  imageStyle,
  closeOnImageClick = true,
  children,
}: LightboxProps) => {
  useEscapeKey(true, onClose);

  return (
    <div
      style={styles.backdrop}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <img
        src={src}
        alt={alt}
        style={{ ...lightboxImage, ...imageStyle }}
        onClick={closeOnImageClick ? undefined : (e) => e.stopPropagation()}
      />
      {children}
    </div>
  );
};

const styles: Record<string, CSSProperties> = {
  backdrop: { ...overlayBackdrop, cursor: "zoom-out" },
};

export default Lightbox;
