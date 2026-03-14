import { useEffect, useState } from "react";

export type Theme = "light" | "dark";

const STORAGE_KEY = "fortress-theme";
const EVENT = "fortress-theme-change";

const readTheme = (): Theme => {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
};

export const applyTheme = (theme: Theme): void => {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
};

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(readTheme);

  useEffect(() => {
    const sync = () => setTheme(readTheme());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  return {
    theme,
    toggle: () => applyTheme(theme === "dark" ? "light" : "dark"),
  };
};
