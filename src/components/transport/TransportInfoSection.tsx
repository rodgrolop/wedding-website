import type { CSSProperties } from "react";
import { BUS_NOTE, VENUES } from "../../data/venues";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import FitWord from "../common/FitWord";
import VenueBlock from "../venues/VenueBlock";
import {
  busNote,
  mobileSectionHeader,
  textSectionWrapper,
  venueGrid,
} from "../../sharedStyles";

// Support section for TRANSPORTE: a "Paradas" heading block followed by one
// block per venue, showing the same info as the map marker tooltips.
const TransportInfoSection = () => {
  const isMobile = useBreakpoint() === "mobile";
  return (
    // On mobile the shared wrapper padding is removed horizontally so each block
    // can own its own side padding (heading 12px, venue blocks 30px), and the
    // top padding is reduced.
    <section
      style={
        isMobile
          ? { ...styles.wrapper, padding: "30px 0 60px" }
          : styles.wrapper
      }
    >
      <div style={styles.grid}>
        {isMobile ? (
          // fixed-size, centred header matching LINEUP / TRANSPORTE
          <div style={styles.headerMobile}>Paradas</div>
        ) : (
          <FitWord text="Paradas" />
        )}

        {VENUES.map((v) => (
          <VenueBlock
            key={v.key}
            venue={v}
            style={isMobile ? { padding: "0 30px" } : undefined}
          />
        ))}
      </div>
      <div style={styles.busNote}>{BUS_NOTE}</div>
    </section>
  );
};

const styles: Record<string, CSSProperties> = {
  wrapper: textSectionWrapper,
  grid: venueGrid,
  // Mobile heading: same sizing as the LINEUP / TRANSPORTE headers, centred,
  // with its own 12px horizontal padding.
  headerMobile: { ...mobileSectionHeader, padding: "0 12px" },
  busNote: { ...busNote, padding: "0 16px" },
};

export default TransportInfoSection;
