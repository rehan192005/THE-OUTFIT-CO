import { useEffect, useRef, useState } from "react";
import { BASE, categories, saleIsOn } from "./catalog.js";
import { HELP_PAGES, shopUrl } from "./pages.js";
import { Link, navigate } from "./router.jsx";

const paths = {
  search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>,
  bag: <><path d="M6 8h12l1 12H5z"/><path d="M9 8a3 3 0 0 1 6 0"/></>,
  orders: <><path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
  close: <path d="M6 6l12 12M18 6 6 18"/>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></>,
  moon: <path d="M20.2 15.3A8.8 8.8 0 0 1 8.7 3.8 8.8 8.8 0 1 0 20.2 15.3Z"/>,
};
export function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
}

const LINKS = ["Shirts", "T-Shirts", "Shoes", "Pants"];
const items = (count) => `${count} ${count === 1 ? "item" : "items"}`;

export const Logo = () => (
  <Link className="logo" to="/" aria-label="The Outfit Co, home">
    <img src={`${BASE}/ecommerce-assets/logo-icon.svg`} alt="" width="36" height="36" /><span>The Outfit Co</span>
  </Link>
);

export function ThemeToggle({ theme, onToggle }) {
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  return <button className="icon-button theme-toggle" type="button" onClick={onToggle} aria-label={label} title={label}><Icon name={theme === "dark" ? "sun" : "moon"} /></button>;
}

// The same header on every page except checkout
export function SiteHeader({ url, theme, onToggleTheme, wishCount, bagCount, onOpenWishlist, onOpenBag }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const headerRef = useRef(null);
  const path = url.split(/[?#]/)[0];
  const here = (address) => (path === address ? "page" : undefined);

  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [url]);

  useEffect(() => {
    if (!menuOpen && !searchOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      headerRef.current.querySelector(searchOpen ? ".search-toggle" : ".menu-button")?.focus();
      setMenuOpen(false);
      setSearchOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen, searchOpen]);

  const submitSearch = (event) => {
    event.preventDefault();
    if (!search.trim()) return;
    navigate(shopUrl("All", { q: search.trim() }));
    setSearch("");
    setSearchOpen(false);
  };
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="announcement" role="region" aria-label="Offers">Free delivery on orders over ₹999 · Easy 7-day returns</div>
      <header className="site-header" ref={headerRef}>
        <div className="header-inner">
          <div className="header-start">
            <button type="button" className="icon-button menu-button" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? "Close menu" : "Menu"} aria-expanded={menuOpen} aria-controls="primary-navigation"><Icon name={menuOpen ? "close" : "menu"} /></button>
            <Logo />
            <div className="navbar-history" role="group" aria-label="Browser history">
              <button type="button" aria-label="Go back" onClick={() => window.history.back()}>←</button>
              <button type="button" aria-label="Go forward" onClick={() => window.history.forward()}>→</button>
            </div>
          </div>
          <nav id="primary-navigation" className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="Primary navigation">
            <Link to="/" aria-current={here("/")} onClick={closeMenu}>Home</Link>
            {LINKS.map((category) => <Link key={category} to={shopUrl(category)} aria-current={here(shopUrl(category))} onClick={closeMenu}>{category}</Link>)}
            <Link to="/#the-rail" onClick={closeMenu}>New In</Link>
            {saleIsOn && <Link className="sale-nav-link" to={shopUrl("Sale")} aria-current={here(shopUrl("Sale"))} onClick={closeMenu}>Sale</Link>}
            <button type="button" className="nav-theme" onClick={onToggleTheme}><span>Appearance</span><strong>{theme === "dark" ? "Switch to light" : "Switch to dark"}</strong></button>
          </nav>
          <div className="header-tools">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button type="button" className="icon-button search-toggle" onClick={() => setSearchOpen((open) => !open)} aria-label="Search" aria-expanded={searchOpen}><Icon name="search" /></button>
            <Link className="icon-button" to="/help/track-order" aria-label="Track your order" title="Track your order"><Icon name="orders" /></Link>
            <button type="button" className="icon-button" onClick={onOpenWishlist} aria-label={`Wishlist, ${items(wishCount)}`}><Icon name="heart" />{wishCount > 0 && <b className="count">{wishCount}</b>}</button>
            <button type="button" className="icon-button" onClick={onOpenBag} aria-label={`Bag, ${items(bagCount)}`}><Icon name="bag" />{bagCount > 0 && <b className="count">{bagCount}</b>}</button>
          </div>
        </div>
        {searchOpen && (
          <form className="search-bar" role="search" onSubmit={submitSearch}>
            <input autoFocus type="search" aria-label="Search the shop" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search shirts, sneakers, watches…" />
            <button className="button button-primary">Search</button>
          </form>
        )}
      </header>
    </>
  );
}

const help = (topic) => <li key={topic}><Link to={`/help/${topic}`}>{HELP_PAGES[topic].title}</Link></li>;

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div><Logo /><p>Everyday shirts, shoes and pants.</p></div>
        <div><h2>Shop</h2><ul>{categories.map((category) => <li key={category}><Link to={shopUrl(category)}>{category === "All" ? "Everything" : category}</Link></li>)}</ul></div>
        <div><h2>Help</h2><ul>{["track-order", "delivery", "returns", "size-guide"].map(help)}</ul></div>
        <div><h2>Company</h2><ul><li><Link to="/about">About us</Link></li>{["contact", "privacy"].map(help)}</ul></div>
      </div>
      <p>© 2026 The Outfit Co. All rights reserved. This is a demo store.</p>
    </footer>
  );
}
