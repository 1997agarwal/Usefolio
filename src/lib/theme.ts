import { writeJson } from "./account";

// Switch between light and dark, and remember it on this device. public/theme.js applies it.
export function switchTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  writeJson("usefolio.theme", next);
  window.dispatchEvent(new CustomEvent("usefolio-theme", { detail: next }));
}
