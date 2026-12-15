/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL de Kong hors développement (vide : même origine que le back-office). */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
