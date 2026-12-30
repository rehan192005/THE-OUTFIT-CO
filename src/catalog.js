// Your shop's contact details. Anything left empty stays off the site; fill one
// in and it appears on the home page and on the Contact page.
export const store = {
  address: "",  // "12 Example Street, Chennai 600001"
  mapUrl: "",   // the link from Google Maps → Share
  whatsapp: "", // with the country code, numbers only: "919876543210"
  email: "",
};
export const hasContact = Boolean(store.address || store.whatsapp || store.email);

// ---------------------------------------------------------------------------
// Every product in the shop, and the rules that go with them. The website and
// the checkout server both read this file, so a price is only written once.
//
// Photos live in public/ecommerce-assets/products/web/, named after the product:
//   <id>-1.webp, <id>-2.webp …  one per entry in galleryViews, in that order
//   <id>-small.webp             the small photo used on cards and in the bag
//
// Optional: color: "Navy"        shown on the product page
//           oldPrice: "₹2,499"   puts the product in the Sale and crosses this out
//           isNew: true          shows the NEW badge
// ---------------------------------------------------------------------------

// The folder the site lives in: "" on its own address, "/<repo name>" on GitHub Pages
export const BASE = (import.meta.env?.BASE_URL || "/").replace(/\/$/, "");
const PHOTOS = `${BASE}/ecommerce-assets/products/web`;

export const products = [
  { id: "2", name: "Oxford cotton shirt", brand: "U.S. Polo Assn.", type: "Shirts", price: "₹1,499", color: "Sky blue", galleryViews: ["Front", "Back"] },
  { id: "3", name: "Linen casual shirt", brand: "Allen Solly", type: "Shirts", price: "₹1,799", color: "Natural", galleryViews: ["Front", "Back"] },
  { id: "4", name: "Slim fit jeans", brand: "Levi's", type: "Pants", price: "₹2,599", color: "Charcoal", galleryViews: ["Front", "Back"] },
  { id: "5", name: "Running sneakers", brand: "Adidas", type: "Footwear", price: "₹2,999", color: "Triple black", galleryViews: ["Front", "Back"] },
  { id: "6", name: "Leather derby shoes", brand: "Red Tape", type: "Footwear", price: "₹2,999", galleryViews: ["Side", "Back"] },
  { id: "7", name: "Analog steel watch", brand: "Titan", type: "Watches", price: "₹3,995", galleryViews: ["Dial", "Case back"] },
  { id: "8", name: "Chronograph watch", brand: "Fastrack", type: "Watches", price: "₹2,495", galleryViews: ["Dial", "Case back"] },
  { id: "9", name: "Slim fit chinos", brand: "Jack & Jones", type: "Pants", price: "₹1,999", color: "Navy", galleryViews: ["Front", "Back"] },
  { id: "10", name: "Slim fit formal trousers", brand: "Arrow", type: "Pants", price: "₹1,899", color: "Black", galleryViews: ["Front", "Back"] },
  { id: "12", name: "Printed casual half-sleeve shirt", brand: "Allen Solly", type: "Shirts", price: "₹1,599", color: "Leaf print", galleryViews: ["Front", "Back", "Detail"] },
  { id: "13", name: "Checked button-down shirt", brand: "Allen Solly", type: "Shirts", price: "₹1,899", color: "Navy check", galleryViews: ["Front", "Back", "Detail"] },
  { id: "14", name: "Crisp white formal shirt", brand: "Arrow", type: "Shirts", price: "₹1,999", color: "White", galleryViews: ["Front", "Back", "Detail"] },
  { id: "40", name: "Green plaid long-sleeve shirt", brand: "The Outfit Co", type: "Shirts", price: "₹1,899", color: "Green plaid", galleryViews: ["Front", "Back"] },
  { id: "42", name: "Brown corduroy pants", brand: "The Outfit Co", type: "Pants", price: "₹2,499", color: "Brown", galleryViews: ["Front"] },
  { id: "43", name: "Cantabil beige colourblock casual sneakers", brand: "Cantabil", type: "Footwear", price: "₹2,499", color: "Beige & white", galleryViews: ["Front"] },
  { id: "31", name: "Essential black cotton crew-neck T-shirt", brand: "The Outfit Co", type: "T-Shirts", price: "₹1,299", color: "Black", galleryViews: ["Front", "Back", "Side"] },
  { id: "35", name: "Essential white cotton crew-neck T-shirt", brand: "The Outfit Co", type: "T-Shirts", price: "₹1,299", color: "White", galleryViews: ["Front", "Back", "Side"] },
  { id: "36", name: "Slim-fit black stretch shirt", brand: "The Outfit Co", type: "Shirts", price: "₹1,899", color: "Black", galleryViews: ["Front"] },
  { id: "32", name: "Relaxed straight-fit jeans", brand: "The Outfit Co", type: "Pants", price: "₹2,499", color: "Light blue", galleryViews: ["Front", "Back", "Back, other side"] },
  { id: "39", name: "Straight-fit pant men", brand: "The Outfit Co", type: "Pants", price: "₹2,499", color: "Washed black", galleryViews: ["Front"] },
  { id: "33", name: "Studded leather ankle boots", brand: "The Outfit Co", type: "Footwear", price: "₹3,999", color: "Black", galleryViews: ["Outer side", "Inner side", "Pair"] },
  { id: "34", name: "Turquoise pendant chain bracelet", brand: "The Outfit Co", type: "Accessories", price: "₹1,499", galleryViews: ["Front"] },
  { id: "37", name: "Raven black lightweight formal derby shoes", brand: "Louis Stitch", type: "Footwear", price: "₹4,499", color: "Black", galleryViews: ["Front"] },
  { id: "38", name: "US Polo shoes", brand: "The Outfit Co", type: "Footwear", price: "₹4,499", color: "White", galleryViews: ["Front"] },
].map((product) => ({
  ...product,
  images: product.galleryViews.map((_, index) => `${PHOTOS}/${product.id}-${index + 1}.webp`),
  thumb: `${PHOTOS}/${product.id}-small.webp`,
}));

export const findProduct = (id) => products.find((product) => product.id === id);
export const isOnSale = (product) => Boolean(product.oldPrice);
export const saleIsOn = products.some(isOnSale);

// What customers see for each type. "Footwear" is called Shoes everywhere on the site.
export const typeLabel = (type) => (type === "Footwear" ? "Shoes" : type);
export const categories = ["All", "Shirts", "T-Shirts", "Shoes", "Pants", "Watches", "Accessories", ...(saleIsOn ? ["Sale"] : [])];
export const inCategory = (product, category) =>
  category === "All" || (category === "Sale" ? isOnSale(product) : typeLabel(product.type) === category);

export function sizeOptions(product) {
  if (product.type === "Footwear") return ["6", "7", "8", "9", "10", "11"];
  if (["Shirts", "T-Shirts", "Pants"].includes(product.type)) return ["S", "M", "L", "XL", "XXL"];
  return ["One Size"];
}

export const FREE_DELIVERY_FROM = 999;
export const DELIVERY_FEE = 99;
export const MAX_QUANTITY = 10; // of one item in one size
export const priceOf = (product) => Number(product.price.replace(/[^\d]/g, ""));
export const inr = (amount) => `₹${amount.toLocaleString("en-IN")}`;
export function totalsFor(lines) {
  const subtotal = lines.reduce((sum, line) => sum + priceOf(line) * line.quantity, 0);
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  return { subtotal, delivery, total: subtotal + delivery };
}
