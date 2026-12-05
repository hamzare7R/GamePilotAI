"use client";

import { useEffect, type ReactNode } from "react";

import { applyStoredAppearance, applyThemePreference } from "@/lib/theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    applyStoredAppearance();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      if (document.documentElement.dataset.theme === "system") {
        applyThemePreference("system");
      }
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  return children;
}
