import type { CSSProperties, ReactNode } from "react";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useElementSize } from "../../hooks/useElementSize";
import { mobileSectionHeader, sectionWrapper, sideWord } from "../../sharedStyles";

interface SideWordSectionProps {
  /** The decorative word; everything is measured from it at runtime. */
  word: string;
  /** Screen edge the word is pinned to; the content fills the other side. */
  side: "left" | "right";
  /** Word distance from the screen edge (px). */
  edgeOffset?: number;
  /** Gap between the word and the content area (px). */
  contentGap?: number;
  mobileHeaderStyle?: CSSProperties;
  /** Extra styles for the desktop (absolutely positioned) content area. */
  contentStyle?: CSSProperties;
  /** Extra styles for the mobile (block) content area. */
  mobileContentStyle?: CSSProperties;
  children: ReactNode;
}

// Section layout shared by the "TRANSPORTE" (map) and "GALERÍA" sections: a
// vertical word pinned to one screen edge with the content filling the rest.
// The section height matches the word's own height, and the content offset is
// measured from it, so the word can be changed freely. On mobile the word
// becomes a horizontal header above a fixed-height content block instead.
const SideWordSection = ({
  word,
  side,
  edgeOffset = 24,
  contentGap = 24,
  mobileHeaderStyle,
  contentStyle,
  mobileContentStyle,
  children,
}: SideWordSectionProps) => {
  const isMobile = useBreakpoint() === "mobile";
  // the word scales with vw -> re-measure so the layout follows it
  const { ref: sideRef, size: wordSize } = useElementSize<HTMLSpanElement>();

  // the content stops just short of the word; it bleeds to the opposite edge
  const contentOffset = edgeOffset + wordSize.width + contentGap;
  const opposite = side === "left" ? "right" : "left";

  return (
    // full-width wrapper -> pins the side word to the screen edge and clips it
    // to this section's height so it can't bleed into neighbouring sections
    <section
      style={
        isMobile ? sectionWrapper : { ...sectionWrapper, minHeight: wordSize.height }
      }
    >
      {isMobile && (
        <span style={{ ...styles.mobileHeader, ...mobileHeaderStyle }}>
          {word}
        </span>
      )}
      <div
        style={
          isMobile
            ? { ...styles.mobileContent, ...mobileContentStyle }
            : {
                ...styles.content,
                ...contentStyle,
                [opposite]: 0,
                [side]: contentOffset,
              }
        }
      >
        {children}
      </div>
      {!isMobile && (
        <span
          ref={sideRef}
          style={{ ...sideWord, [side]: `${edgeOffset}px` }}
        >
          {word}
        </span>
      )}
    </section>
  );
};

const styles: Record<string, CSSProperties> = {
  // Desktop: fills the section height; the side offsets are set inline.
  content: {
    position: "absolute",
    top: 0,
    bottom: 0,
    overflow: "hidden",
  },
  // Mobile: a normal block below the header, full width with a fixed height
  // (the desktop layout's height depends on the rotated word).
  mobileContent: {
    position: "relative",
    width: "100%",
    height: "60vh",
    marginTop: "1rem",
    overflow: "hidden",
  },
  mobileHeader: {
    ...mobileSectionHeader,
    width: "80%",
    maxWidth: "1280px",
  },
};

export default SideWordSection;
