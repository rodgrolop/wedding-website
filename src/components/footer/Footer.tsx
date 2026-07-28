import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { VENUES, directionsUrl } from "../../data/venues";

// Footer: 4 blocks. The first shows the wedding brand/location/date; the other
// 3 repeat the venue info from the "Paradas" section.
const Footer = () => {
  const [faqOpen, setFaqOpen] = useState(false);

  // Close the popup with Escape.
  useEffect(() => {
    if (!faqOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFaqOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [faqOpen]);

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
          <div key={v.key} style={styles.block}>
            {v.time && (
              <div style={styles.time}>
                <strong>Hora: </strong>
                {v.time}
              </div>
            )}
            <div style={styles.name}>{v.name}</div>
            <div style={styles.address}>{v.address}</div>
            {v.description && <p style={styles.text}>{v.description}</p>}
            {v.phone && (
              <a
                style={styles.link}
                href={`tel:${v.phone.replace(/\s+/g, "")}`}
              >
                {v.phone}
              </a>
            )}
            {v.website && (
              <a
                style={styles.link}
                href={v.website}
                target="_blank"
                rel="noreferrer"
              >
                Web
              </a>
            )}
            <a
              style={styles.link}
              href={directionsUrl(v.address)}
              target="_blank"
              rel="noreferrer"
            >
              Cómo llegar
            </a>
          </div>
        ))}
      </div>

      <div style={styles.busNote}>
        La vuelta del autobús será a las 6:30 aproximadamente. Realiza las
        mismas paradas que en la ida.
      </div>

      {faqOpen && (
        <div
          style={styles.modalOverlay}
          onClick={() => setFaqOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalTitle}>Número de cuenta:</div>
            <div style={styles.modalText}>ES89 0049 1770 9528 1030 6215</div>
            <button
              type="button"
              style={styles.modalClose}
              onClick={() => setFaqOpen(false)}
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
    width: "100%",
    boxSizing: "border-box",
    backgroundColor: "black",
    color: "white",
    fontFamily: "Roboto Mono, monospace",
    padding: "60px 30px",
    // extra breathing room above and below the footer
    margin: "30px 0",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "24px",
    alignItems: "stretch",
  },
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
  block: {
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    fontSize: "0.9rem",
    lineHeight: 1.4,
  },
  // Same font size as the venue names (styles.name) but weight 500.
  faqButton: {
    fontFamily: "Roboto Mono, monospace",
    fontSize: "1.05rem",
    fontWeight: 500,
    color: "white",
    background: "transparent",
    border: "none",
    padding: 0,
    cursor: "pointer",
    width: "fit-content",
  },
  modalOverlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1000,
    background: "rgba(0,0,0,0.9)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
  },
  modal: {
    position: "relative",
    backgroundColor: "black",
    border: "1px solid rgba(255,255,255,0.35)",
    borderRadius: "12px",
    padding: "32px 40px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    fontFamily: "Roboto Mono, monospace",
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
  // Full-width note below the blocks; same font treatment as the venue names.
  busNote: {
    width: "100%",
    boxSizing: "border-box",
    marginTop: "40px",
    textAlign: "center",
    fontWeight: 700,
    fontSize: "1.05rem",
    lineHeight: 1.4,
  },
};

export default Footer;
