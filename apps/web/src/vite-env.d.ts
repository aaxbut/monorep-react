/// <reference types="vite/client" />
declare module '*.css' {
  const content: Record<string, string>;
  export default content;
}
interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_FLAGSMITH_ENV_ID: string;
  readonly VITE_USE_MOCK_DATA: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
