import { randomInt } from "node:crypto";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findProduct, priceOf, sizeOptions, totalsFor, MAX_QUANTITY } from "../src/catalog.js";
import { validateCheckout } from "../src/checkoutValidation.js";

// Orders are kept in orders/orders.jsonl, one order per line. The folder holds
// customers' names and addresses: it is never served by the website, and it
// should not be uploaded or shared.
const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ordersFile = () => path.join(process.env.ORDERS_DIR || path.join(projectRoot, "orders"), "orders.jsonl");

const MAX_BODY = 16_384;
const MAX_LINES = 50;
// No 0/O or 1/I/L, so a number is easy to read out over the phone
const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function newOrderNumber(now) {
  const day = now.toISOString().slice(2, 10).replaceAll("-", "");
  return `OC-${day}-${Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("")}`;
}

// Prices always come from catalog.js, never from the browser.
export function buildLines(items) {
  if (!Array.isArray(items) || !items.length) return { error: "Your bag is empty." };
  if (items.length > MAX_LINES) return { error: "There are too many different items in this order." };
  const lines = [];
  for (const item of items) {
    const product = typeof item?.id === "string" ? findProduct(item.id) : null;
    if (!product) return { error: "One of the items is no longer available. Please check your bag." };
    if (!sizeOptions(product).includes(item.size)) return { error: `Please choose a size for ${product.name}.` };
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) {
      return { error: `Please choose between 1 and ${MAX_QUANTITY} of ${product.name}.` };
    }
    lines.push({ id: product.id, name: product.name, size: item.size, quantity: item.quantity, price: product.price });
  }
  return { lines };
}

async function placeOrder(payload) {
  const { values: customer, errors } = validateCheckout(payload?.customer);
  if (Object.keys(errors).length) return { status: 400, body: { errors } };
  if (payload.payment !== "cod") return { status: 400, body: { message: "Only cash on delivery is available in this demo." } };
  const { lines, error } = buildLines(payload.items);
  if (error) return { status: 400, body: { message: error } };

  const now = new Date();
  const { subtotal, delivery, total } = totalsFor(lines);
  const order = {
    number: newOrderNumber(now),
    placedAt: now.toISOString(),
    payment: "cod",
    items: lines.map((line) => ({ ...line, lineTotal: priceOf(line) * line.quantity })),
    subtotal,
    delivery,
    total,
    customer,
  };
  const file = ordersFile();
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, `${JSON.stringify(order)}\n`, "utf8");
  return { status: 201, body: { order } };
}

// Both the number and the email must match, so a number alone reveals nothing.
async function trackOrder(payload) {
  const number = typeof payload?.number === "string" ? payload.number.trim().toUpperCase() : "";
  const email = typeof payload?.email === "string" ? payload.email.trim().toLowerCase() : "";
  if (!number || !email) return { status: 400, body: { message: "Enter your order number and email address." } };
  let saved = "";
  try {
    saved = await readFile(ordersFile(), "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  for (const line of saved.split("\n")) {
    if (!line.includes(number)) continue;
    try {
      const order = JSON.parse(line);
      if (order.number === number && order.customer.email.toLowerCase() === email) return { status: 200, body: { order } };
    } catch { /* A half-written line must not hide the other orders. */ }
  }
  return { status: 404, body: { message: "We can't find that order. Check the number and the email you used." } };
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw Object.assign(new Error("Request is too large."), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("Invalid request body."), { status: 400 });
  }
}

const actions = { "/api/orders": placeOrder, "/api/orders/track": trackOrder };

// Answers the order requests. Returns false for any other address. Used by both
// the live server (server.mjs) and the local preview (vite.config.js).
export async function handleOrders(req, res) {
  const pathname = (req.url || "").split("?")[0];
  const action = Object.hasOwn(actions, pathname) ? actions[pathname] : null;
  if (!action) return false;
  const send = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...(status === 405 ? { Allow: "POST" } : {}),
    });
    res.end(JSON.stringify(body));
  };
  if (req.method !== "POST") { send(405, { message: "Method not allowed." }); return true; }
  try {
    const { status, body } = await action(await readJson(req));
    send(status, body);
  } catch (error) {
    if (!error.status) console.error("Order request failed:", error);
    send(error.status || 500, { message: error.status ? error.message : "We couldn't save your order. Please try again." });
  }
  return true;
}

// Lets the local preview (npm run dev) take orders the same way the live server does.
export function ordersInPreview() {
  const use = (server) => {
    server.middlewares.use(async (req, res, next) => {
      if (!(await handleOrders(req, res))) next();
    });
  };
  return { name: "outfit-orders", configureServer: use, configurePreviewServer: use };
}
