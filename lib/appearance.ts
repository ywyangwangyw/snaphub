export const APPEARANCE_KEY = "snapAppearance";
export const STOCK_THEME_KEY = "sw-theme";
export const APPEARANCE_EVENT = "snap-appearance";

export type SnapTheme = "dark" | "light";

export const LIGHT_CANVAS = "#f6f4f0";
export const DARK_CANVAS = "#0b0c10";

/** Runs before paint on Farm, Stock, Flights, and admin sign-in. */
export const APPEARANCE_BOOT = `(function(){try{var p=location.pathname||"";var tool=p==="/admin"||p.indexOf("/admin/")===0||p.indexOf("/flights")===0||p.indexOf("/stock")===0||p.indexOf("/mobile")===0;if(!tool)return;var t=localStorage.getItem("${APPEARANCE_KEY}")||localStorage.getItem("${STOCK_THEME_KEY}");if(t!=="light"&&t!=="dark")t=p.indexOf("/stock")===0?"dark":"light";var canvas=t==="light"?"${LIGHT_CANVAS}":"${DARK_CANVAS}";document.documentElement.setAttribute("data-appearance",t);document.documentElement.style.background=canvas;document.documentElement.style.colorScheme=t;if(document.body)document.body.style.background=canvas;}catch(e){}})();`;

export function isSnapTheme(value: string | null | undefined): value is SnapTheme {
  return value === "light" || value === "dark";
}
