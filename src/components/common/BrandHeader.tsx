import type { CSSProperties } from "react";
import { MONO_FONT } from "../../sharedStyles";

// "BODAMJ RODRIGO" wordmark shown at the top of the standalone pages.
const BrandHeader = () => (
  <header style={styles.header}>
    <span style={styles.white}>BODAMJ</span>
    <span style={styles.outline}>RODRIGO</span>
  </header>
);

const styles: Record<string, CSSProperties> = {
  header: {
    display: "flex",
    alignItems: "baseline",
    gap: "2px",
    fontFamily: MONO_FONT,
    fontWeight: 700,
    fontSize: "1.6rem",
    lineHeight: 1,
  },
  white: { color: "white" },
  outline: { color: "transparent", WebkitTextStroke: "1px white" },
};

export default BrandHeader;
