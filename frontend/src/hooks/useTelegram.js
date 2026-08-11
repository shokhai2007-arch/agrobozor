import { useEffect, useState } from "react";
import WebApp from "@twa-dev/sdk";

/**
 * Telegram WebApp SDK bilan ishlash uchun markaziy hook.
 * Theme o'zgaruvchilarini CSS custom property'larga bog'laydi,
 * WebApp.ready()/expand() ni chaqiradi, initData'ni qaytaradi.
 */
export function useTelegram() {
  const [themeParams, setThemeParams] = useState(WebApp.themeParams);

  useEffect(() => {
    WebApp.ready();
    WebApp.expand();

    applyTheme(WebApp.themeParams);

    const handleThemeChange = () => {
      setThemeParams(WebApp.themeParams);
      applyTheme(WebApp.themeParams);
    };

    WebApp.onEvent("themeChanged", handleThemeChange);
    return () => WebApp.offEvent("themeChanged", handleThemeChange);
  }, []);

  return {
    webApp: WebApp,
    themeParams,
    initData: WebApp.initData,
    user: WebApp.initDataUnsafe?.user,
    haptic: WebApp.HapticFeedback,
  };
}

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme.bg_color) root.style.setProperty("--tg-bg", theme.bg_color);
  if (theme.text_color) root.style.setProperty("--tg-text", theme.text_color);
  if (theme.hint_color) root.style.setProperty("--tg-hint", theme.hint_color);
  if (theme.link_color) root.style.setProperty("--tg-link", theme.link_color);
  if (theme.button_color) root.style.setProperty("--tg-button", theme.button_color);
  if (theme.button_text_color) root.style.setProperty("--tg-button-text", theme.button_text_color);
  if (theme.secondary_bg_color) root.style.setProperty("--tg-secondary-bg", theme.secondary_bg_color);

  // O'ziga xos qatlam ranglari — colorScheme bo'yicha (light'da CSS :root fallback'iga mos)
  const dark = WebApp.colorScheme === "dark";
  root.style.setProperty("--tg-surface", dark ? "#232E3C" : "#FFFFFF");
  root.style.setProperty("--tg-border", dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.08)");
  root.style.setProperty("--tg-step", dark ? "rgba(255,255,255,0.20)" : "rgba(0,0,0,0.10)");
  root.style.setProperty("--tg-overlay-icon", dark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.30)");
  root.style.setProperty("--tg-price", dark ? "#7CA35C" : "#456B29");
  root.style.setProperty("--tg-skeleton-a", dark ? "rgba(255,255,255,0.08)" : "#EDE8D6");
  root.style.setProperty("--tg-skeleton-b", dark ? "rgba(255,255,255,0.03)" : "#F7F5EE");
}
