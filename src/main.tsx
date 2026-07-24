import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import App from "./App.tsx";
import AdminPage from "./components/admin/AdminPage.tsx";
import UploadPage from "./components/gallery/UploadPage.tsx";
import GalleryPage from "./components/gallery/GalleryPage.tsx";
import AlbumPage from "./components/gallery/AlbumPage.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/subir" element={<UploadPage />} />
        <Route path="/galeria" element={<GalleryPage />} />
        <Route path="/album" element={<AlbumPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
