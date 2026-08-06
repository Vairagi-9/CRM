import { useState, useEffect } from "react";
import { useAppSelector } from "@/store/hooks";

export function useTheme() {
  const { theme } = useAppSelector((s) => s.auth);
  const [prefersDark, setPrefersDark] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: dark)").matches : false
  );

  useEffect(() => {
    const m = window.matchMedia("(prefers-color-scheme: dark)");
    const h = (e: MediaQueryListEvent) => setPrefersDark(e.matches);
    m.addEventListener("change", h);
    return () => m.removeEventListener("change", h);
  }, []);

  const isDark = theme === "system" ? prefersDark : theme === "dark";
  return {
    isDark,
    accent:     isDark ? "#6C8FFF" : "#FF4D4D",
    accentSoft: isDark ? "rgba(108,143,255,0.10)" : "rgba(255,77,77,0.08)",
    text:       isDark ? "#FFFFFF" : "#1A1D2E",
    sub:        isDark ? "rgba(255,255,255,0.72)" : "#9AA0B4",
    cardBg:     isDark ? "" : "#FFFFFF",
    cardBorder: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)",
    cardShadow: isDark ? "0 2px 16px rgba(0,0,0,0.4)" : "0 2px 12px rgba(0,0,0,0.06)",
    pageBg:     isDark ? "#0b0f1e" : "#f4f6fb",
  };
}
