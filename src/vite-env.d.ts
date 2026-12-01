/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
declare const __BUILD_SHA__: string;

interface ImportMetaEnv {
  readonly VITE_RELAY_URL?: string;
  /** '0' for builds without the relay (GitHub Pages): online play is turned off */
  readonly VITE_ONLINE?: string;
}
