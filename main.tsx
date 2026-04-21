import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { setupOnlineSync } from "./lib/syncManager";
import { HelmetProvider } from "react-helmet-async";
import './i18n'; // initialize i18next

// Guard: don't register service worker in iframe/preview
const isInIframe = (() => {
  try { return window.self !== window.top; } catch { return true; }
})();
const isPreviewHost =
  window.location.hostname.includes("id-preview--") ||
  window.location.hostname.includes("lovableproject.com");

if (isPreviewHost || isInIframe) {
  navigator.serviceWorker?.getRegistrations().then((regs) => {
    regs.forEach((r) => r.unregister());
  });
}

// Setup offline sync
setupOnlineSync();

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
