import { useCallback, useState } from "react";
import type { CSSProperties } from "react";
import { BUS_NOTE, VENUES } from "../../data/venues";
import { useEscapeKey } from "../../hooks/useEscapeKey";
import VenueBlock from "../venues/VenueBlock";
import {
  MONO_FONT,
  busNote,
  overlayBackdrop,
  textSectionWrapper,
  venueGrid,
} from "../../sharedStyles";

// Footer: 4 blocks. The first shows the wedding brand/location/date; the other
// 3 repeat the venue info from the "Paradas" section.
const Footer = () => {
  const [faqOpen, setFaqOpen] = useState(false);
  const closeFaq = useCallback(() => setFaqOpen(false), []);

  useEscapeKey(faqOpen, closeFaq);

  return (
    <footer style={styles.wrapper}>
      <div style={styles.grid}>
        <div style={styles.brandBlock}>
          <div style={styles.brandTitle}>
            <span style={styles.brandGrey}>BODA</span>
            <span style={styles.brandWhite}>MJ</span>
            <span style={styles.brandOutline}>RODRIGO</span>
          </div>
          <div style={styles.brandLocation}>
            Salones María Luisa - Torredonjimeno
          </div>
          <div style={styles.brandDate}>1 de Agosto de 2026 - 20:00</div>
          <button
            type="button"
            style={styles.faqButton}
            onClick={() => setFaqOpen(true)}
          >
            PREGUNTAS FRECUENTES
          </button>
        </div>

        {VENUES.map((v) => (
          <VenueBlock key={v.key} venue={v} />
        ))}
      </div>

      <div style={styles.busNote}>{BUS_NOTE}</div>

      {faqOpen && (
        <div
          style={styles.modalOverlay}
          onClick={closeFaq}
          role="dialog"
          aria-modal="true"
        >
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalTitle}>Número de cuenta:</div>
            <div style={styles.modalText}>ES89 0049 1770 9528 1030 6215</div>
            <button
              type="button"
              style={styles.modalClose}
              onClick={closeFaq}
              aria-label="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </footer>
  );
};

const styles: Record<string, CSSProperties> = {
  wrapper: {
    ...textSectionWrapper,
    // extra breathing room above and below the footer
    margin: "30px 0",
  },
  grid: venueGrid,
  brandBlock: {
    // centred vertically within the block, left-aligned content
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "flex-start",
    gap: "10px",
  },
  brandTitle: {
    // small enough to fit "BODAMJRODRIGO" on a single line inside the block
    fontSize: "clamp(2.5rem, 2.2vw, 1.6rem)",
    fontWeight: 700,
    lineHeight: 1,
    whiteSpace: "nowrap",
  },
  brandWhite: {
    // same look as App's whiteH1
    color: "white",
    WebkitTextStroke: "1px white",
  },
  brandGrey: {
    color: "#383838",
    WebkitTextStroke: "1px #383838",
  },
  brandOutline: {
    // black fill + white outline, same stroke method as the other headers.
    color: "black",
    WebkitTextStroke: "1px white",
  },
  brandLocation: {
    color: "#7c7c7c",
    fontSize: "0.9rem",
    fontWeight: 300,
    lineHeight: 1.3,
  },
  brandDate: {
    color: "white",
    fontSize: "0.9rem",
    fontWeight: 300,
    lineHeight: 1.3,
  },
  // Same font size as the venue names but weight 500.
  faqButton: {
    fontFamily: MONO_FONT,
    fontSize: "1.05rem",
    fontWeight: 500,
    color: "white",
    background: "transparent",
    border: "none",
    padding: 0,
    cursor: "pointer",
    width: "fit-content",
  },
  modalOverlay: overlayBackdrop,
  modal: {
    position: "relative",
    backgroundColor: "black",
    border: "1px solid rgba(255,255,255,0.35)",
    borderRadius: "12px",
    padding: "32px 40px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    fontFamily: MONO_FONT,
    color: "white",
    maxWidth: "90vw",
    boxSizing: "border-box",
  },
  modalTitle: {
    fontWeight: 700,
    fontSize: "1.05rem",
  },
  modalText: {
    fontWeight: 300,
    fontSize: "0.95rem",
    color: "#cfcfcf",
    wordBreak: "break-word",
  },
  modalClose: {
    position: "absolute",
    top: "10px",
    right: "10px",
    width: "32px",
    height: "32px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "transparent",
    border: "none",
    color: "rgba(255,255,255,0.7)",
    fontSize: "1rem",
    cursor: "pointer",
    padding: 0,
  },
  busNote,
};

export default Footer;
