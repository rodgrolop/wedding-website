import type { CSSProperties } from "react";
import PhotoUpload from "./PhotoUpload";
import BackToHome from "../nav/BackToHome";
import BrandHeader from "../common/BrandHeader";
import { brandSubtitle, standalonePage } from "../../sharedStyles";

// Standalone upload experience served at /subir. It skips the preloader and
// hero entirely so guests land directly on the drag-drop / camera box.
const UploadPage = () => {
  return (
    <main style={styles.page}>
      <BrandHeader />
      <p style={styles.subtitle}>Comparte tus fotos con nosotros</p>
      <PhotoUpload />
      <BackToHome />
    </main>
  );
};

const styles: Record<string, CSSProperties> = {
  page: { ...standalonePage, paddingTop: "48px" },
  subtitle: { ...brandSubtitle, marginBottom: "0" },
};

export default UploadPage;
