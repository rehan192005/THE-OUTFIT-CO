import { useState } from "react";
import { SizeSelect, Totals } from "./bag.jsx";
import { DELIVERY_FEE, findProduct, FREE_DELIVERY_FROM, hasContact, inr, priceOf, products, sizeOptions, store, totalsFor, typeLabel } from "./catalog.js";
import { validateCheckout, validateCheckoutField } from "./checkoutValidation.js";
import { Logo, ThemeToggle } from "./layout.jsx";
import { HELP_PAGES, shopUrl } from "./pages.js";
import { Link, navigate } from "./router.jsx";

// GitHub Pages and VS Code's Go Live button can't save orders, so those copies of
// the site keep them in the visitor's own browser. Everywhere else they go to server/orders.js.
const IN_BROWSER = ["pages", "live"].includes(import.meta.env.MODE);
const ORDERS = "outfit-orders";
const browserOrders = () => {
  try { const saved = JSON.parse(localStorage.getItem(ORDERS)); return Array.isArray(saved) ? saved : []; } catch { return []; }
};

async function send(path, payload) {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  return { ok: response.ok, ...(await response.json()) };
}

async function placeOrder(payload) {
  if (!IN_BROWSER) return send("/api/orders", payload);
  const lines = payload.items.map((item) => ({ ...findProduct(item.id), ...item }));
  const now = new Date();
  const letters = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (number) => letters[number % letters.length]).join("");
  const order = {
    number: `OC-${now.toISOString().slice(2, 10).replaceAll("-", "")}-${code}`,
    placedAt: now.toISOString(),
    payment: "cod",
    items: lines.map((line) => ({ id: line.id, name: line.name, size: line.size, quantity: line.quantity, price: line.price, lineTotal: priceOf(line) * line.quantity })),
    ...totalsFor(lines),
    customer: payload.customer,
  };
  localStorage.setItem(ORDERS, JSON.stringify([...browserOrders(), order].slice(-20)));
  return { ok: true, order };
}

async function findOrder({ number, email }) {
  if (!IN_BROWSER) return send("/api/orders/track", { number, email });
  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const order = browserOrders().find((saved) => same(saved.number, number) && same(saved.customer.email, email));
  return order ? { ok: true, order } : { ok: false, message: "We can't find that order. This demo only knows orders placed in this same browser." };
}

// Remembers the order just placed, so its page survives a refresh in this tab.
const KEY = "outfit-last-order";
let memory = null;
export function rememberOrder(order) {
  memory = order;
  try { sessionStorage.setItem(KEY, JSON.stringify(order)); } catch { /* kept in memory */ }
}
export function recallOrder(number) {
  let order = memory;
  try { order ||= JSON.parse(sessionStorage.getItem(KEY)); } catch { /* nothing saved */ }
  return order?.number === number ? order : null;
}

export function OrderDetails({ order }) {
  const { customer } = order;
  return (
    <div className="order-details">
      <section aria-label="Items in this order">
        <h2>What you ordered</h2>
        <ul className="checkout-items">
          {order.items.map((item) => (
            <li className="checkout-item" key={`${item.id}-${item.size}`}>
              {findProduct(item.id) ? <img src={findProduct(item.id).thumb} alt="" /> : <span />}
              <div><strong>{item.name}</strong><span>Size: {item.size} · Qty: {item.quantity}</span></div>
              <b>{inr(item.lineTotal)}</b>
            </li>
          ))}
        </ul>
        <Totals {...order} />
      </section>
      <section aria-label="Delivery and payment" className="order-facts">
        <h2>Delivery address</h2>
        <address>{customer.name}<br/>{customer.address}<br/>{customer.city} {customer.postalCode}<br/>{customer.phone}</address>
        <h2>Payment</h2>
        <p>Cash on delivery</p>
        <h2>Ordered on</h2>
        <p>{new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}</p>
      </section>
    </div>
  );
}

export function TrackOrder({ number = "" }) {
  const [order, setOrder] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const find = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    setOrder(null);
    try {
      const result = await findOrder(Object.fromEntries(new FormData(event.currentTarget)));
      if (result.ok) setOrder(result.order);
      else setMessage(result.message);
    } catch {
      setMessage("We can't look up orders right now. Please try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form className="track-form" onSubmit={find}>
        <label>Order number<input name="number" defaultValue={number} required autoComplete="off" autoCapitalize="characters" placeholder="OC-261230-ABC234" /></label>
        <label>Email address<input name="email" type="email" required autoComplete="email" /></label>
        <button className="button button-primary">{busy ? "Looking…" : "Find my order"}</button>
      </form>
      <p className="field-error" role="alert">{message}</p>
      {order && (
        <div role="status">
          <p className="order-status"><strong>Order {order.number} is received.</strong> This is a demo store, so it won't be sent out.</p>
          <OrderDetails order={order} />
        </div>
      )}
    </>
  );
}

const CONTACT = [["email", "Email address", { type: "email", autoComplete: "email" }]];
const DELIVERY = [
  ["name", "Full name", { autoComplete: "name" }],
  ["phone", "Phone", { type: "tel", inputMode: "numeric", autoComplete: "tel-national" }],
  ["address", "Address", { autoComplete: "street-address", full: true }],
  ["city", "City", { autoComplete: "address-level2" }],
  ["postalCode", "Postal code", { inputMode: "numeric", autoComplete: "postal-code" }],
];

export function Checkout({ bag, theme, onToggleTheme }) {
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);


  const check = ({ currentTarget: { name, value } }) => setErrors((all) => ({ ...all, [name]: validateCheckoutField(name, value) }));

  const submit = async (event) => {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const { values: customer, errors: found } = validateCheckout(Object.fromEntries(new FormData(form)));
    const showErrors = (list) => {
      setErrors(list);
      form.elements[Object.keys(list)[0]]?.focus();
    };
    setMessage("");
    if (Object.keys(found).length) { showErrors(found); return; }
    setErrors({});
    if (bag.needsSize.length) {
      setMessage(`Choose a size for ${bag.needsSize.map((line) => line.name).join(", ")} in the order summary.`);
      return;
    }
    setSending(true);
    try {
      const result = await placeOrder({ customer, payment: "cod", items: bag.lines.map(({ id, size, quantity }) => ({ id, size, quantity })) });
      if (!result.ok) {
        if (result.errors) showErrors(result.errors);
        else setMessage(result.message);
        return;
      }
      rememberOrder(result.order);
      bag.clear();
      navigate(`/order/${result.order.number}`, { replace: true });
    } catch {
      setMessage("Checkout is not available right now. Your bag is safe, so please try again in a moment.");
    } finally {
      setSending(false);
    }
  };

  const field = ([name, label, { full, ...props }]) => (
    <label key={name} className={full ? "checkout-field-full" : undefined}>
      {label}
      <input name={name} required aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `checkout-${name}-error` : undefined} onBlur={check} onChange={(event) => { if (errors[name]) check(event); }} {...props} />
      {errors[name] && <span className="field-error" id={`checkout-${name}-error`} role="alert">{errors[name]}</span>}
    </label>
  );

  return (
    <>
      <header className="checkout-header">
        <Logo />
        <Link className="checkout-back" to={shopUrl()}>Continue shopping</Link>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>
      <main className="checkout-page" id="top" tabIndex={-1}>
        <section className="checkout-form">
          <p className="checkout-kicker">Demo store · no real payment</p>
          <h1>Checkout</h1>
          <form noValidate onSubmit={submit}>
            <h2>Contact</h2>
            {CONTACT.map(field)}
            <h2>Delivery address</h2>
            <div className="checkout-field-grid">{DELIVERY.map(field)}</div>
            <fieldset className="payment-options">
              <legend>Payment</legend>
              <label className="payment-option"><input type="radio" name="payment" value="cod" defaultChecked /> Cash on delivery</label>
              <label className="payment-option is-off"><input type="radio" name="payment" value="online" disabled /> Card / UPI <small>Not available in this demo</small></label>
            </fieldset>
            <p className="field-error checkout-message" role="alert">{message}</p>
            <button className="button button-primary checkout-submit" type="submit" disabled={!bag.lines.length || sending}>
              {!bag.lines.length ? "Your bag is empty" : sending ? "Placing your order…" : `Place order · ${inr(bag.total)}`}
            </button>
          </form>
        </section>
        <aside className="checkout-summary" aria-label="Order summary">
          <h2>Order summary</h2>
          {bag.lines.length ? (
            <ul className="checkout-items">
              {bag.lines.map((line) => (
                <li className="checkout-item" key={line.key}>
                  <img src={line.thumb} alt="" />
                  <div>
                    <strong>{line.name}</strong>
                    {line.size ? <span>Size: {line.size} · Qty: {line.quantity}</span> : <SizeSelect line={line} invalid={Boolean(message)} onChange={(size) => { bag.setSize(line, size); setMessage(""); }} />}
                  </div>
                  <b>{inr(priceOf(line) * line.quantity)}</b>
                </li>
              ))}
            </ul>
          ) : <p>Your bag is empty. <Link to={shopUrl()}>Browse the collection</Link></p>}
          <Totals {...bag} />
        </aside>
      </main>
    </>
  );
}

export function Order({ number }) {
  const order = recallOrder(number);
  if (!order) {
    return (
      <main className="info-page" id="top" tabIndex={-1}>
        <h1>Find your order</h1>
        <p>Enter the email address you ordered with to see order {number}.</p>
        <TrackOrder number={number} />
      </main>
    );
  }
  return (
    <main className="info-page order-page" id="top" tabIndex={-1}>
      <p className="shop-kicker">Order confirmed (demo)</p>
      <h1>Thank you, {order.customer.name}</h1>
      <p className="order-number">Your order number is <strong>{order.number}</strong></p>
      <p>Your order is saved{IN_BROWSER ? " in this browser" : ""}. This is a demo store: nothing will be charged or delivered, and no email is sent, so note the number down if you want to look the order up later.</p>
      <OrderDetails order={order} />
      <div className="order-actions"><Link className="button button-primary" to={shopUrl()}>Keep shopping</Link><Link to="/help/track-order">Track an order</Link></div>
    </main>
  );
}

const sizeRows = [...new Set(products.map((product) => product.type))].map((type) => [typeLabel(type), sizeOptions({ type })]);

// Only facts the shop already states. Update these when the real rules are set.
const TOPICS = {
  "track-order": () => <><p>Enter your order number and the email address you used at checkout.</p><TrackOrder /></>,
  delivery: () => (
    <>
      <h2>What it costs</h2>
      <p>Delivery is free on orders of {inr(FREE_DELIVERY_FROM)} or more. Below that it is {inr(DELIVERY_FEE)}. The bag shows the exact amount before you order.</p>
      <h2>How you pay</h2>
      <p>Cash on delivery. Card and UPI payments are not available yet.</p>
      <h2>This is a demo</h2>
      <p>Orders are saved so you can try the whole shop, but nothing is sent out.</p>
    </>
  ),
  returns: () => (
    <>
      <h2>7-day returns</h2>
      <p>You can return a piece within 7 days.</p>
      <p>This is a demo store, so there is nothing to send back yet.</p>
    </>
  ),
  "size-guide": () => (
    <>
      <p>These are the sizes we list. The sizes for one piece are on its own page.</p>
      <table className="size-table">
        <thead><tr><th scope="col">Item</th><th scope="col">Sizes</th></tr></thead>
        <tbody>{sizeRows.map(([name, sizes]) => <tr key={name}><th scope="row">{name}</th><td>{sizes.join(", ")}</td></tr>)}</tbody>
      </table>
      <p>We don't have chest, waist or foot measurements yet.</p>
    </>
  ),
  contact: () => hasContact ? (
    <dl className="contact-list">
      {store.address && <div><dt>Visit</dt><dd>{store.address}{store.mapUrl && <> · <a href={store.mapUrl} target="_blank" rel="noreferrer">Open in Maps</a></>}</dd></div>}
      {store.whatsapp && <div><dt>WhatsApp</dt><dd><a href={`https://wa.me/${store.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">+{store.whatsapp.replace(/\D/g, "")}</a></dd></div>}
      {store.email && <div><dt>Email</dt><dd><a href={`mailto:${store.email}`}>{store.email}</a></dd></div>}
    </dl>
  ) : (
    <>
      <p>This is a demo store, so there is no shop or phone line to contact.</p>
      <p>Looking for something you ordered here? <Link to="/help/track-order">Track your order</Link>.</p>
    </>
  ),
  privacy: () => (
    <>
      <h2>In your browser</h2>
      <p>Your bag, your wishlist and your light or dark setting are saved on your own device so they are there when you come back. Clearing this site's data in your browser removes them.</p>
      <h2>When you order</h2>
      {IN_BROWSER
        ? <p>What you type at checkout (name, email, phone and address) is saved only in this browser, so you can look the order up again here. It is not sent to us. We don't ask for card details.</p>
        : <p>We save what you type at checkout (name, email, phone and address) together with the items you ordered. It is used to show you the order when you look it up. We don't ask for card details.</p>}
      <h2>What we don't do</h2>
      <p>This site has no advertising or visitor tracking, and it does not pass your details to other companies.</p>
    </>
  ),
};

export function Help({ topic }) {
  const Content = TOPICS[topic];
  return (
    <main className="info-page" id="top" tabIndex={-1}>
      <Link className="back-link" to="/">← Back to home</Link>
      <h1>{HELP_PAGES[topic].title}</h1>
      <Content />
    </main>
  );
}
