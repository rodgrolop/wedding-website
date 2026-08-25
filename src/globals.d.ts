declare module "@fontsource/*" {}

interface ImportMetaEnv {
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
  readonly VITE_GALLERY_API?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
declare module "*.glsl?raw" {
  const value: string;
  export default value;
}
