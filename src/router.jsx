import { startTransition, useEffect, useState } from "react";
import { BASE } from "./catalog.js";

// A small router: the address bar decides the page, Back and Forward return to
// the same place on the page, and links still open in a new tab when asked.
const POSITIONS = "outfit-scroll";
let positions = {};
try { positions = JSON.parse(sessionStorage.getItem(POSITIONS)) || {}; } catch { /* start fresh */ }

// The rest of the site writes addresses from "/". Only this file knows about BASE.
const readUrl = () => {
  const { pathname, search, hash } = window.location;
  const inside = pathname === BASE || pathname.startsWith(`${BASE}/`);
  return ((inside ? pathname.slice(BASE.length) : pathname) || "/") + search + hash;
};
const makeKey = () => Math.random().toString(36).slice(2, 10);

// Old links looked like /#product/3
const fixOldLink = () => {
  const old = window.location.hash.match(/^#product\/([^/?#]+)/);
  if (old) window.history.replaceState(window.history.state, "", `${BASE}/product/${old[1]}`);
};
fixOldLink();

// VS Code's Go Live button can open the home page as /index.html
if (window.location.pathname === `${BASE}/index.html`) window.history.replaceState(window.history.state, "", `${BASE}/${window.location.search}${window.location.hash}`);

if (!window.history.state?.key) window.history.replaceState({ key: makeKey() }, "");
window.history.scrollRestoration = "manual";

let current = { url: readUrl(), scroll: positions[window.history.state.key] ?? (window.location.hash ? "hash" : 0) };
const listeners = new Set();
const show = (next) => { current = next; listeners.forEach((listener) => listener()); };

window.addEventListener("scroll", () => { positions[window.history.state?.key] = Math.round(window.scrollY); }, { passive: true });
window.addEventListener("pagehide", () => {
  try { sessionStorage.setItem(POSITIONS, JSON.stringify(positions)); } catch { /* only loses the scroll place */ }
});
window.addEventListener("popstate", () => {
  fixOldLink();
  const saved = positions[window.history.state?.key];
  if (!window.history.state?.key) window.history.replaceState({ key: makeKey() }, "");
  show({ url: readUrl(), scroll: saved ?? (window.location.hash ? "hash" : 0) });
});

// scroll: "top" (a new page) or "keep" (the same page with another filter)
export function navigate(url, { replace = false, scroll = "top" } = {}) {
  const from = replace ? window.history.state?.from : readUrl();
  if (replace || url === readUrl()) window.history.replaceState({ key: window.history.state?.key || makeKey(), from }, "", BASE + url);
  else window.history.pushState({ key: makeKey(), from }, "", BASE + url);
  show({ url: readUrl(), scroll: window.location.hash ? "hash" : scroll === "keep" ? null : 0 });
}

export const cameFrom = () => window.history.state?.from || "";

// A transition keeps the old page on screen until the new one is loaded
export function useLocation() {
  const [location, setLocation] = useState(current);
  useEffect(() => {
    const listener = () => startTransition(() => setLocation(current));
    listeners.add(listener);
    listener();
    return () => listeners.delete(listener);
  }, []);
  return location;
}

export function restoreScroll({ scroll, url }) {
  if (scroll === null) return;
  if (scroll === "hash") {
    document.getElementById(url.split("#")[1])?.scrollIntoView({ behavior: "instant" });
    return;
  }
  window.scrollTo({ top: scroll, behavior: "instant" });
}

export function Link({ to, onClick, replace, scroll, children, ...props }) {
  return (
    <a
      href={BASE + to}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate(to, { replace, scroll });
      }}
    >
      {children}
    </a>
  );
}
