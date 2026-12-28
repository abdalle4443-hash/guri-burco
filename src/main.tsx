import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "./index.css";
import App from "./App";
import { registerServiceWorker } from "./lib/pwa";
import { installGlobalErrorCapture } from "./lib/errorLog";

installGlobalErrorCapture();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

registerServiceWorker();
