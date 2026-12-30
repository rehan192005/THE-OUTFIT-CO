import { categories, findProduct, inCategory, products, sizeOptions } from "./catalog.js";

// Which page an address belongs to, and the title and description it gets in
// search results and shared links. The website and server/server.mjs both use this.
export const SITE = "The Outfit Co";
const TAGLINE = "Free delivery on orders over ₹999 and 7-day returns.";

export const HELP_PAGES = {
  "track-order": { title: "Track your order", description: "Look up an order with its number and your email address." },
  delivery: { title: "Delivery", description: "What delivery costs and how you pay." },
  returns: { title: "Returns", description: "How long you have to return something." },
  "size-guide": { title: "Size guide", description: "The sizes we list for shirts, T-shirts, pants and shoes." },
  contact: { title: "Contact us", description: "How to reach The Outfit Co." },
  privacy: { title: "Privacy policy", description: "What this site stores, where, and how to remove it." },
};

export const shopUrl = (category = "All", { q = "", sort = "", page = 1 } = {}) => {
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (sort) query.set("sort", sort);
  if (page > 1) query.set("page", String(page));
  const text = query.toString();
  return `/shop/All/${encodeURIComponent(category)}${text ? `?${text}` : ""}`;
};
export const productUrl = (product) => `/product/${product.id}`;

export function findPage(url) {
  const missing = { page: "missing", title: `Page not found | ${SITE}`, description: "This page doesn't exist.", hidden: true };
  let pathname, searchParams, parts;
  try {
    ({ pathname, searchParams } = new URL(url, "http://site"));
    parts = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return missing;
  }
  const [section, second, third] = parts;

  if (!parts.length) {
    return { page: "home", title: `${SITE} | Everyday shirts, shoes and pants`, description: `Shirts, T-shirts, pants, shoes and watches for every day. ${TAGLINE}` };
  }
  if (section === "shop" && parts.length === 3) {
    const wanted = third.toLowerCase() === "footwear" ? "shoes" : third.toLowerCase();
    const category = categories.find((name) => name.toLowerCase() === wanted);
    if (!category || second.toLowerCase() !== "all") return missing;
    const q = (searchParams.get("q") || "").trim();
    const count = products.filter((product) => inCategory(product, category)).length;
    const name = category === "All" ? "The collection" : category;
    return {
      page: "shop", category, q, sort: searchParams.get("sort") || "", number: Math.max(1, parseInt(searchParams.get("page"), 10) || 1),
      title: `${q ? `Results for “${q}”` : name} | ${SITE}`,
      description: `${category === "All" ? `All ${count} pieces` : `${count} ${category.toLowerCase()}`} at ${SITE}. ${TAGLINE}`,
      hidden: Boolean(q),
    };
  }
  if (section === "product" && parts.length === 2) {
    const product = findProduct(second);
    if (!product) return missing;
    const sizes = sizeOptions(product);
    return {
      page: "product", product,
      title: `${product.name} | ${SITE}`,
      description: `${product.name}${product.color ? ` in ${product.color.toLowerCase()}` : ""} by ${product.brand}, ${product.price}.${sizes.length > 1 ? ` Sizes ${sizes[0]} to ${sizes.at(-1)}.` : ""} ${TAGLINE}`,
      image: product.images[0],
    };
  }
  if (section === "help" && parts.length === 2 && Object.hasOwn(HELP_PAGES, second)) {
    const { title, description } = HELP_PAGES[second];
    return { page: "help", topic: second, title: `${title} | ${SITE}`, description };
  }
  if (section === "order" && parts.length === 2) return { page: "order", number: second, title: `Your order | ${SITE}`, description: "Your order details.", hidden: true };
  if (section === "about" && parts.length === 1) return { page: "about", title: `About us | ${SITE}`, description: "Dependable clothing, footwear and accessories, thoughtfully chosen for every day." };
  if (section === "checkout" && parts.length === 1) return { page: "checkout", title: `Checkout | ${SITE}`, description: "Finish your order.", hidden: true };
  return missing;
}

const escape = (text) => text.replace(/[&<>"]/g, (letter) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[letter]);

// The tags server.mjs puts into index.html, so shared links show the right page.
export function pageTags(page, origin = "") {
  const title = escape(page.title);
  const description = escape(page.description);
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    ...(page.hidden ? ['<meta name="robots" content="noindex" />'] : []),
    `<meta property="og:site_name" content="${SITE}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${escape(origin + (page.image || "/share.jpg"))}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
}
