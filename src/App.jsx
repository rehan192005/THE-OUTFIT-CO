import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { BagDrawer, useBag, WishlistDrawer } from "./bag.jsx";
import { MAX_QUANTITY, products } from "./catalog.js";
import { Home } from "./home.jsx";
import { SiteFooter, SiteHeader } from "./layout.jsx";
import { findPage } from "./pages.js";
import { restoreScroll, useLocation } from "./router.jsx";
import { Missing, Product, Shop } from "./shop.jsx";
import "./styles.css";

// Products and prices: catalog.js · addresses and page titles: pages.js
// Contact details: also catalog.js · saving orders: ../server/orders.js

// Visited less often, so they load only when opened
const About = lazy(() => import("./about").then((file) => ({ default: file.About })));
const Checkout = lazy(() => import("./checkout").then((file) => ({ default: file.Checkout })));
const Help = lazy(() => import("./checkout").then((file) => ({ default: file.Help })));
const Order = lazy(() => import("./checkout").then((file) => ({ default: file.Order })));

const stored = (key, fallback) => {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
};
const store = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* keeps working until the page closes */ }
};
const readWishes = () => {
  try { const saved = JSON.parse(stored("outfit-wishlist", "[]")); return Array.isArray(saved) ? saved : []; } catch { return []; }
};

const setMeta = (attribute, name, content) => {
  let tag = document.head.querySelector(`meta[${attribute}="${name}"]`);
  if (!content) { tag?.remove(); return; }
  if (!tag) { tag = document.createElement("meta"); tag.setAttribute(attribute, name); document.head.append(tag); }
  tag.setAttribute("content", content);
};

// Runs once the page's own code is there, so Back lands in the right place
function PageReady({ location }) {
  const first = useRef(true);
  useLayoutEffect(() => {
    if (location.scroll !== null) {
      // Screen readers and the Tab key start from the new page
      if (!first.current) document.getElementById("top")?.focus({ preventScroll: true });
      restoreScroll(location);
    }
    first.current = false;
    if (!location.scroll) return undefined;
    const again = requestAnimationFrame(() => restoreScroll(location)); // sections that measure themselves
    return () => cancelAnimationFrame(again);
  }, [location]);
  return null;
}

function App() {
  const location = useLocation();
  const page = useMemo(() => findPage(location.url), [location.url]);
  const bag = useBag();
  const [theme, setTheme] = useState(() => (stored("outfit-theme") === "dark" ? "dark" : "light"));
  const [wishes, setWishes] = useState(readWishes);
  const [open, setOpen] = useState(""); // "bag" or "wishlist"
  const [toast, setToast] = useState("");

  useEffect(() => { store("outfit-theme", theme); }, [theme]);

  useEffect(() => {
    document.title = page.title;
    setMeta("name", "description", page.description);
    setMeta("name", "robots", page.hidden ? "noindex" : "");
  }, [page]);

  // A change of page closes whatever was open on top of the old one
  useEffect(() => { setOpen(""); }, [location.url]);

  useEffect(() => {
    const onStorage = (event) => { if (event.key === "outfit-wishlist") setWishes(readWishes()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const addToBag = (added, { quiet = false } = {}) => {
    const full = added.find((item) => (bag.lines.find((line) => line.id === item.id && line.size === item.selectedSize)?.quantity || 0) + (item.quantity || 1) > MAX_QUANTITY);
    bag.add(added);
    if (full) setToast(`You can order up to ${MAX_QUANTITY} of one size`);
    else if (!quiet) setToast(added.length > 1 ? "Full look added to your bag" : `${added[0].name} added to your bag`);
  };

  const toggleWish = (name) => {
    const saved = readWishes();
    const next = saved.includes(name) ? saved.filter((item) => item !== name) : [...saved, name];
    store("outfit-wishlist", JSON.stringify(next));
    setWishes(next);
  };

  const toggleTheme = () => setTheme((current) => (current === "dark" ? "light" : "dark"));
  const shared = { wishes, onAdd: addToBag, onToggleWish: toggleWish };

  return (
    <div className="app" data-theme={theme}>
      <a className="skip-link" href="#top" onClick={(event) => { event.preventDefault(); document.getElementById("top")?.focus(); }}>Skip to content</a>
      {page.page !== "checkout" && (
        <SiteHeader
          url={location.url}
          theme={theme}
          onToggleTheme={toggleTheme}
          wishCount={wishes.length}
          bagCount={bag.count}
          onOpenWishlist={() => setOpen("wishlist")}
          onOpenBag={() => setOpen("bag")}
        />
      )}
      <Suspense fallback={<main id="top" className="page-loading" aria-busy="true" />}>
        {page.page === "home" && <Home {...shared} />}
        {page.page === "shop" && <Shop {...page} {...shared} />}
        {page.page === "product" && <Product key={page.product.id} product={page.product} {...shared} />}
        {page.page === "checkout" && <Checkout bag={bag} theme={theme} onToggleTheme={toggleTheme} />}
        {page.page === "order" && <Order number={page.number} />}
        {page.page === "about" && <About />}
        {page.page === "help" && <Help key={page.topic} topic={page.topic} />}
        {page.page === "missing" && <Missing />}
        <PageReady location={location} />
      </Suspense>
      <SiteFooter />
      <div role="status" className="toast-area">
        {toast && <div className="toast"><span>{toast}</span>{page.page !== "checkout" && <button type="button" onClick={() => { setToast(""); setOpen("bag"); }}>View bag</button>}</div>}
      </div>
      {open === "bag" && <BagDrawer bag={bag} onClose={() => setOpen("")} />}
      {open === "wishlist" && <WishlistDrawer products={products.filter((product) => wishes.includes(product.name))} onClose={() => setOpen("")} onToggle={toggleWish} />}
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
