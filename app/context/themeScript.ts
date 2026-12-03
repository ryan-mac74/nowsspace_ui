import { THEME_STORAGE_KEY, THEME_PREFERENCE_STORAGE_KEY } from "@/core/config";

export const MEDIA_QUERY = "(prefers-color-scheme: dark)";

/**
 * Runs in <head> before first paint (see layout.tsx) so the saved choice, or
 * the OS setting by default, is applied without a flash of the wrong theme.
 */
export const themeInitScript = `(function(){try{localStorage.removeItem(${JSON.stringify(THEME_PREFERENCE_STORAGE_KEY)});var p=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var d=p==="dark"||(p!=="light"&&window.matchMedia(${JSON.stringify(MEDIA_QUERY)}).matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;
