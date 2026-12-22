import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/press-start-2p/latin-400.css";
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-600.css";
import App from "./App";
import "./styles.css";
import { countVisit } from "./lib/analytics";
import { initSettings } from "./lib/settings";
import { setPageHidden, startMusic } from "./lib/audio";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Missing #root element in index.html");

initSettings();
countVisit();

// iOS only unlocks audio when a touch *ends*, so the swipe that starts a level isn't enough on its own.
for (const type of ["touchend", "click"]) document.addEventListener(type, startMusic, { passive: true });
document.addEventListener("visibilitychange", () => setPageHidden(document.hidden));

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline support / installability: only in the production build.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        const urls = performance.getEntriesByType("resource").map((r) => r.name);
        reg.active?.postMessage({ type: "precache", urls: [...urls, location.href] });
      })
      .catch(() => {});
  });
}
