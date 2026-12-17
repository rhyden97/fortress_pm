import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App";
import "./index.css";

const isTauri = "__TAURI_INTERNALS__" in window;

if (isTauri) {
  document.documentElement.classList.add("tauri-app");
}

if (import.meta.env.PROD && !isTauri && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js");
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
