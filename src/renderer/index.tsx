import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ToastProvider } from "./contexts/ToastContext";
import { ConfirmProvider } from "./contexts/ConfirmContext";
// Self-hosted: the app is offline software and must never reach a font CDN.
import "@fontsource-variable/space-grotesk/wght.css";
import "@fontsource-variable/ibm-plex-sans/wght.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "./styles/variables.css";
import i18n from "../i18n";

// Menus and update dialogs come from the main process, which follows this.
const reportLanguage = (code: string | undefined) => {
  if (!code) return;
  document.documentElement.lang = code;
  window.electronAPI?.setAppLanguage(code).catch(() => {});
};
reportLanguage(i18n.resolvedLanguage ?? i18n.language);
i18n.on("languageChanged", reportLanguage);

// Find the root element
const container = document.getElementById("root");
if (!container) {
  throw new Error("Root element not found");
}

// Create root and render app
const root = createRoot(container);
root.render(
  <ToastProvider>
    <ConfirmProvider>
      <App />
    </ConfirmProvider>
  </ToastProvider>
);
