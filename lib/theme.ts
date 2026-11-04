export type Theme = "light" | "dark";
export function storedTheme(storage: Pick<Storage, "getItem">): Theme {
  try {
    const value = storage.getItem("ironsync-theme") || storage.getItem("ironsync_theme");
    return value === "dark" ? "dark" : "light";
  } catch { return "light"; }
}
// Fixed first-paint bootstrap, containing no user-supplied HTML.
export const themeBootstrap = `(function(){try{var t=localStorage.getItem('ironsync-theme')||localStorage.getItem('ironsync_theme');var d=t==='dark';document.documentElement.classList.toggle('dark',d);document.documentElement.classList.toggle('light',!d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;
