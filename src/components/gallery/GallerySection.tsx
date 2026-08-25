import SideWordSection from "../common/SideWordSection";
import PhotoGrid from "./PhotoGrid";

// vertical word pinned to the RIGHT (mirrors MapSection's left word). change
// freely -> section height and reserved-space offset are measured from it.
const SIDE_WORD = "GALERÍA";

// Gallery section: reserved content area on the left, the vertical word on the
// right.
const GallerySection = () => (
  <SideWordSection
    word={SIDE_WORD}
    side="right"
    mobileHeaderStyle={{ padding: "6px 0" }}
  >
    <PhotoGrid />
  </SideWordSection>
);

export default GallerySection;
