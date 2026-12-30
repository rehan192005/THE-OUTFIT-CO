import { useCallback, useEffect, useRef, useState } from "react";
import { findProduct, FREE_DELIVERY_FROM, inr, MAX_QUANTITY, priceOf, sizeOptions, totalsFor } from "./catalog.js";
import { productUrl } from "./pages.js";
import { Link, navigate } from "./router.jsx";

// The bag is a list of { id, size, quantity } kept in the browser, so it is
// still there after closing the tab and is the same in every tab. Names, photos
// and prices are looked up in catalog.js each time and are never out of date.
const KEY = "outfit-bag";

const clean = (items) => {
  const lines = [];
  for (const item of Array.isArray(items) ? items : []) {
    const product = findProduct(String(item?.id));
    if (!product) continue;
    const sizes = sizeOptions(product);
    const wanted = item.size ?? item.selectedSize ?? "";
    const size = sizes.includes(wanted) ? wanted : sizes.length === 1 ? sizes[0] : "";
    const quantity = Math.max(1, Math.floor(Number(item.quantity)) || 1);
    // The same piece in the same size is one line with a higher quantity
    const same = lines.find((line) => line.id === product.id && line.size === size);
    if (same) same.quantity = Math.min(MAX_QUANTITY, same.quantity + quantity);
    else lines.push({ id: product.id, size, quantity: Math.min(MAX_QUANTITY, quantity) });
  }
  return lines;
};

let memory = null; // used when the browser blocks storage
function read() {
  try {
    const saved = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY); // older visits used sessionStorage
    return clean(JSON.parse(saved || "[]"));
  } catch {
    return memory || [];
  }
}
function write(items) {
  memory = items;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
    sessionStorage.removeItem(KEY);
  } catch { /* the bag still works until the page closes */ }
}

export function useBag() {
  const [items, setItems] = useState(read);

  useEffect(() => {
    const onStorage = (event) => { if (event.key === KEY || event.key === null) setItems(read()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Always start from what is saved, so two tabs never undo each other's changes
  const update = useCallback((change) => {
    const next = clean(change(read()));
    write(next);
    setItems(next);
  }, []);

  const isLine = (line) => (item) => item.id === line.id && item.size === line.size;
  const lines = items.map((item) => ({ ...findProduct(item.id), ...item, key: `${item.id}-${item.size}` }));
  return {
    lines,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    needsSize: lines.filter((line) => !line.size),
    ...totalsFor(lines),
    add: (added) => update((all) => [...all, ...added]),
    remove: (line) => update((all) => all.filter((item) => !isLine(line)(item))),
    setQuantity: (line, quantity) => update((all) => all.map((item) => (isLine(line)(item) ? { ...item, quantity } : item))),
    setSize: (line, size) => update((all) => all.map((item) => (isLine(line)(item) ? { ...item, size } : item))),
    clear: () => update(() => []),
  };
}

// One pop-up for the bag, the wishlist and the size guide. The browser's own
// <dialog> keeps the keyboard inside it and closes it with Escape.
export function Dialog({ label, className, onClose, children }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    const root = document.documentElement;
    const previous = { overflow: root.style.overflow, padding: root.style.paddingRight };
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (scrollbar) root.style.paddingRight = `${scrollbar}px`;
    dialog.showModal();
    return () => {
      root.style.overflow = previous.overflow;
      root.style.paddingRight = previous.padding;
      if (dialog.open) dialog.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      onCancel={(event) => { event.preventDefault(); close.current(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) close.current(); }}
    >
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}

export const DialogHead = ({ title, onClose, closeLabel }) => (
  <div className="drawer-head">
    <h2>{title}</h2>
    <button type="button" autoFocus onClick={onClose} aria-label={closeLabel}><span aria-hidden="true">×</span></button>
  </div>
);

export const SizeSelect = ({ line, onChange, invalid }) => {
  const sizes = sizeOptions(line);
  if (sizes.length === 1) return <span className="line-size">{sizes[0]}</span>;
  return (
    <label className="line-size">
      <span>Size</span>
      <select value={line.size} aria-label={`Size of ${line.name}`} aria-invalid={invalid} onChange={(event) => onChange(event.target.value)}>
        {!line.size && <option value="">Choose</option>}
        {sizes.map((size) => <option key={size}>{size}</option>)}
      </select>
    </label>
  );
};

export const Totals = ({ subtotal, delivery, total }) => (
  <dl className="totals">
    <div><dt>Subtotal</dt><dd>{inr(subtotal)}</dd></div>
    <div><dt>Delivery</dt><dd>{delivery ? inr(delivery) : "Free"}</dd></div>
    <div className="is-total"><dt>Total</dt><dd>{inr(total)}</dd></div>
  </dl>
);

export function BagDrawer({ bag, onClose }) {
  const [askSize, setAskSize] = useState(false);
  const listRef = useRef(null);

  const checkout = () => {
    if (bag.needsSize.length) {
      setAskSize(true);
      [...listRef.current.querySelectorAll("select")].find((select) => !select.value)?.focus();
      return;
    }
    onClose();
    navigate("/checkout");
  };

  return (
    <Dialog className="side-drawer bag-drawer" label="Your bag" onClose={onClose}>
      <DialogHead title={bag.count ? `Your bag (${bag.count})` : "Your bag"} onClose={onClose} closeLabel="Close bag" />
      {!bag.lines.length ? (
        <div className="drawer-empty">
          <p>Your bag is empty.</p>
          <Link className="button button-primary" to="/shop/All/All" onClick={onClose}>Browse the collection</Link>
        </div>
      ) : (
        <>
          <ul className="bag-lines" ref={listRef}>
            {bag.lines.map((line) => (
              <li className="bag-item" key={line.key}>
                <Link className="bag-photo" to={productUrl(line)} onClick={onClose} tabIndex={-1} aria-hidden="true"><img src={line.thumb} alt="" /></Link>
                <div className="bag-info">
                  <Link className="bag-name" to={productUrl(line)} onClick={onClose}>{line.name}</Link>
                  <span className="bag-each">{line.price}{line.quantity > 1 ? " each" : ""}</span>
                  <SizeSelect line={line} invalid={askSize && !line.size} onChange={(size) => bag.setSize(line, size)} />
                  <div className="bag-controls">
                    <div className="stepper" role="group" aria-label={`Quantity of ${line.name}`}>
                      <button type="button" disabled={line.quantity === 1} onClick={() => bag.setQuantity(line, line.quantity - 1)} aria-label="One less">−</button>
                      <output>{line.quantity}</output>
                      <button type="button" disabled={line.quantity >= MAX_QUANTITY} onClick={() => bag.setQuantity(line, line.quantity + 1)} aria-label="One more">+</button>
                    </div>
                    <button type="button" className="text-button" onClick={() => bag.remove(line)} aria-label={`Remove ${line.name}`}>Remove</button>
                  </div>
                </div>
                <strong className="bag-line-total">{inr(priceOf(line) * line.quantity)}</strong>
              </li>
            ))}
          </ul>
          <div className="bag-foot">
            <Totals {...bag} />
            {bag.delivery > 0 && <p className="bag-hint">Add {inr(FREE_DELIVERY_FROM - bag.subtotal)} more for free delivery.</p>}
            <p className="field-error" role="alert">{askSize && bag.needsSize.length ? `Choose a size for ${bag.needsSize.map((line) => line.name).join(", ")}.` : ""}</p>
            <button type="button" className="button button-primary bag-checkout" onClick={checkout}>Proceed to checkout</button>
          </div>
        </>
      )}
    </Dialog>
  );
}

export function WishlistDrawer({ products, onClose, onToggle }) {
  return (
    <Dialog className="side-drawer wishlist-panel" label="Saved pieces" onClose={onClose}>
      <DialogHead title="Saved pieces" onClose={onClose} closeLabel="Close wishlist" />
      {products.length ? (
        <ul className="wishlist-items">
          {products.map((product) => (
            <li key={product.id}>
              <Link className="wishlist-product-image" to={productUrl(product)} onClick={onClose} tabIndex={-1} aria-hidden="true"><img src={product.thumb} alt="" /></Link>
              <div>
                <small>{product.brand}</small>
                <Link className="bag-name" to={productUrl(product)} onClick={onClose}>{product.name}</Link>
                <span>{product.price}</span>
                <button type="button" onClick={() => onToggle(product.name)} aria-label={`Remove ${product.name}`}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="wishlist-empty">Your wishlist is empty. Save a piece to keep it close.</p>}
    </Dialog>
  );
}
