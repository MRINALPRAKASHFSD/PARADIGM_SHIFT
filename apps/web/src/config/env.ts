import { loadWebConfig, type WebRuntimeConfig } from "@paradigm-shift/config";

export function getWebConfig(): WebRuntimeConfig {
  return loadWebConfig({
    VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
    VITE_APP_NAME: import.meta.env.VITE_APP_NAME,
  });
}
