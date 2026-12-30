import { useEffect, useState } from "react";
import { Dialog, DialogHead } from "./bag.jsx";
import { categories, inCategory, MAX_QUANTITY, priceOf, products, sizeOptions, typeLabel } from "./catalog.js";
import { flyToBag } from "./flyToBag.js";
import { Icon } from "./layout.jsx";
import { productUrl, shopUrl } from "./pages.js";
import { cameFrom, Link, navigate } from "./router.jsx";

export function Pagination({ page, pageCount, onChange, label = "Product pages" }) {
  if (pageCount <= 1) return null;
  const first = Math.max(1, Math.min(page - 2, pageCount - 4));
  const numbers = Array.from({ length: Math.min(pageCount, 5) }, (_, index) => first + index);
  return (
    <nav className="pagination" aria-label={label}>
      <button className="pagination-step" type="button" disabled={page === 1} onClick={() => onChange(page - 1)}><span aria-hidden="true">‹</span> Previous</button>
      {numbers.map((number) => (
        <button type="button" key={number} className={page === number ? "is-current" : ""} aria-label={`Page ${number}`} aria-current={page === number ? "page" : undefined} onClick={() => onChange(number)}>{number}</button>
      ))}
      <button className="pagination-step" type="button" disabled={page === pageCount} onClick={() => onChange(page + 1)}>Next <span aria-hidden="true">›</span></button>
    </nav>
  );
}

export const Price = ({ product }) => (
  <>{product.price}{product.oldPrice && <s className="old-price"><span className="visually-hidden">was </span>{product.oldPrice}</s>}</>
);

export function ProductCard({ product, saved, onToggleWish, showType = false }) {
  const to = productUrl(product);
  return (
    <article className="product-card">
      <Link className="product-image" to={to} aria-label={`View ${product.name}`}><img src={product.thumb} alt="" loading="lazy" decoding="async" /></Link>
      {onToggleWish && <button type="button" className={`wish-button ${saved ? "saved" : ""}`} onClick={() => onToggleWish(product.name)} aria-label={`${saved ? "Remove" : "Save"} ${product.name} ${saved ? "from" : "to"} wishlist`}><Icon name="heart" /></button>}
      <p className="product-brand">{product.brand}</p>
      <h3><Link to={to}>{product.name}</Link></h3>
      {showType && <p className="product-type">{typeLabel(product.type)}</p>}
      <p className="product-price"><Price product={product} /></p>
      <Link className="button button-add" to={to} aria-label={`View details of ${product.name}`}>View details</Link>
    </article>
  );
}

function getProductViews(product) {
  const images = Array.isArray(product.images) ? product.images : [];
  if (Array.isArray(product.galleryViews) && product.galleryViews.length) {
    return product.galleryViews.map((view, index) => {
      const image = images[index];
      return {
        label: typeof view === "string" ? view : view.label || `View ${index + 1}`,
        src: typeof image === "string" ? image : image?.src || (typeof view === "object" ? view.src : "") || "",
      };
    });
  }
  return images.map((image, index) => typeof image === "string"
    ? { label: `View ${index + 1}`, src: image }
    : { label: image.label || `View ${index + 1}`, src: image.src || "" });
}

export function ProductImageGallery({ product }) {
  const views = getProductViews(product);
  const [activeIndex, setActiveIndex] = useState(0);
  const [shareMessage, setShareMessage] = useState("");

  useEffect(() => {
    setActiveIndex(0);
    setShareMessage("");
  }, [product.id]);

  const showView = (index) => {
    if (!views.length) return;
    setActiveIndex((index + views.length) % views.length);
  };

  const shareProduct = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setShareMessage("Product link copied");
      } else setShareMessage("Copy this page link to share the product");
    } catch (error) {
      if (error?.name !== "AbortError") setShareMessage("Unable to share this product right now");
    }
  };

  const activeView = views[activeIndex];
  const hasThumbnails = views.length > 1;

  return (
    <section className={`product-image-gallery${hasThumbnails ? " has-thumbnails" : ""}`} aria-label={`${product.name} image gallery`}>
      {hasThumbnails && <div className="product-gallery-thumbnails" role="group" aria-label="Product views">
        {views.map((view, index) => (
          <button
            type="button"
            key={`${product.id}-${index}-${view.label}`}
            className={`product-gallery-thumb${activeIndex === index ? " is-active" : ""}${view.src ? " has-image" : " is-pending"}`}
            onClick={() => showView(index)}
            aria-label={view.src ? `View ${product.name}, ${view.label}` : `${view.label} image for ${product.name} is pending`}
            aria-pressed={activeIndex === index}
          >
            {view.src ? <img src={view.src} alt="" loading={index === 0 ? "eager" : "lazy"} /> : <span>{view.label}</span>}
          </button>
        ))}
      </div>}

      <div className="product-gallery-main">
        {product.isNew && <span className="product-gallery-new">NEW</span>}
        <button className="product-gallery-share" type="button" onClick={shareProduct} aria-label={`Share ${product.name}`} title="Share product">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4"/></svg>
        </button>
        {activeView?.src ? (
          <img className="product-gallery-main-image" src={activeView.src} alt={`${product.name} — ${activeView.label}`} />
        ) : (
          <div className="product-gallery-empty" role="img" aria-label={`${product.name}, ${activeView?.label || "product"} image not added yet`}>
            <svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="11" width="48" height="42" rx="3"/><circle cx="23" cy="25" r="4"/><path d="m13 47 14-14 8 8 7-7 9 9"/></svg>
            <strong>{product.name}</strong>
            <span>{activeView?.label || "Product"} image will appear here</span>
          </div>
        )}
        {views.length > 1 && <>
          <button type="button" className="product-gallery-arrow product-gallery-prev" onClick={() => showView(activeIndex - 1)} aria-label="Previous product image">‹</button>
          <button type="button" className="product-gallery-arrow product-gallery-next" onClick={() => showView(activeIndex + 1)} aria-label="Next product image">›</button>
        </>}
      </div>
      <span className="product-gallery-share-message" role="status">{shareMessage}</span>
    </section>
  );
}

const PER_PAGE = 8;
const SORTS = {
  "price-low": ["Price: low to high", (a, b) => priceOf(a) - priceOf(b)],
  "price-high": ["Price: high to low", (a, b) => priceOf(b) - priceOf(a)],
  name: ["Name: A to Z", (a, b) => a.name.localeCompare(b.name)],
};

// Every word has to match, so "black shirt" finds "Slim-fit black stretch shirt".
const matches = (product, q) => {
  const text = `${product.name} ${product.type} ${typeLabel(product.type)} ${product.brand} ${product.color || ""}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
};

// The filter, search, sorting and page number all live in the address, so Back
// from a product returns to exactly the same list.
export function Shop({ category, q, sort, number, wishes, onToggleWish }) {
  const found = products.filter((product) => inCategory(product, category) && matches(product, q));
  const chosenSort = Object.hasOwn(SORTS, sort) ? sort : "";
  if (chosenSort) found.sort(SORTS[chosenSort][1]);
  const pageCount = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const page = Math.min(number, pageCount);
  const shown = found.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <main className="shop-page" id="top" tabIndex={-1}>
      <Link className="back-link" to="/">← Back to home</Link>
      <p className="shop-kicker">The Outfit Co. / Collection</p>
      <h1>{q ? `Results for “${q}”` : category === "All" ? "The collection" : category}</h1>
      {q && <Link className="search-clear" to={shopUrl(category, { sort: chosenSort })}>Clear search</Link>}
      <nav className="shop-category-filters" aria-label="Filter by category">
        {categories.map((name) => <Link key={name} to={shopUrl(name, { q, sort: chosenSort })} scroll="keep" className={name === category ? "is-active" : ""} aria-current={name === category ? "page" : undefined}>{name}</Link>)}
      </nav>
      <div className="shop-toolbar">
        <p role="status">{found.length} {found.length === 1 ? "piece" : "pieces"}</p>
        <label>Sort by <select value={chosenSort} onChange={(event) => navigate(shopUrl(category, { q, sort: event.target.value }), { replace: true, scroll: "keep" })}>
          <option value="">Featured</option>
          {Object.entries(SORTS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
      </div>
      <h2 className="visually-hidden">Products</h2>
      {shown.length ? (
        <div className="product-grid">
          {shown.map((product) => <ProductCard key={product.id} product={product} showType saved={wishes.includes(product.name)} onToggleWish={onToggleWish} />)}
        </div>
      ) : (
        <p className="no-results">{q ? `Nothing matches “${q}”${category === "All" ? "" : ` in ${category}`}. Try a different word.` : `There is nothing in ${category} right now.`}</p>
      )}
      <Pagination page={page} pageCount={pageCount} onChange={(next) => navigate(shopUrl(category, { q, sort: chosenSort, page: next }))} />
    </main>
  );
}

export function Product({ product, wishes, onAdd, onToggleWish }) {
  const sizes = sizeOptions(product);
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0] : "");
  const [sizeError, setSizeError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(""); // "", "flying" or "done"
  const [guideOpen, setGuideOpen] = useState(false);
  const [pincode, setPincode] = useState("");
  const [pincodeMessage, setPincodeMessage] = useState("");

  // The product page lists everything else of the same kind: shirts with shirts, and so on.
  const others = products.filter((other) => other.type === product.type && other.id !== product.id);
  const category = typeLabel(product.type);
  const kind = category === "T-Shirts" ? "T-shirts" : category.toLowerCase();
  const saved = wishes.includes(product.name);
  const chosen = { ...product, selectedSize: size, quantity };

  const hasSize = (message) => { setSizeError(size ? "" : message); return Boolean(size); };

  const addToBag = (event) => {
    if (adding || !hasSize("Please select a size before adding to your bag.")) return; // a double press adds one item
    setAdding("flying");
    flyToBag(document.querySelector(".product-gallery-main img"), event.currentTarget, () => {
      onAdd([chosen]);
      setAdding("done");
      window.setTimeout(() => setAdding(""), 1600);
    });
  };

  const buyNow = () => {
    if (adding || !hasSize("Please select a size before continuing.")) return;
    onAdd([chosen], { quiet: true });
    navigate("/checkout");
  };

  const checkPincode = (event) => {
    event.preventDefault();
    setPincodeMessage(/^[1-9]\d{5}$/.test(pincode)
      ? "That pincode is valid. This demo store doesn't check delivery areas."
      : "Enter a 6-digit pincode that does not start with 0.");
  };

  // Return to the exact list the visitor came from, with its page and filters
  const goBack = (event) => {
    if (!cameFrom().startsWith("/shop/") || event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    event.preventDefault();
    window.history.back();
  };

  return (
    <main className="product-detail" id="top" tabIndex={-1}>
      <Link className="back-link" to={shopUrl()} onClick={goBack}>← Back to products</Link>
      <div className="product-detail-grid">
        <ProductImageGallery product={product} />
        <div className="product-detail-info">
          <p className="product-brand">{product.brand}</p>
          <h1>{product.name}</h1>
          <p className="product-detail-type">{category}</p>
          <p className="product-detail-price"><Price product={product} /></p>
          {product.color && <p className="product-colour"><b>Colour</b> {product.color}</p>}
          <fieldset className="size-selector">
            <legend>{sizes.length === 1 ? "Size" : "Select size"}</legend>
            <div className="size-options">
              {sizes.map((option) => <button type="button" key={option} className={size === option ? "size-option is-selected" : "size-option"} aria-pressed={size === option} onClick={() => { setSize(option); setSizeError(""); }}>{option}</button>)}
            </div>
            {sizeError && <p className="size-error" role="alert">{sizeError}</p>}
          </fieldset>
          {sizes.length > 1 && <button className="size-guide-trigger" type="button" onClick={() => setGuideOpen(true)}>Size guide ↗</button>}
          <div className="quantity-picker" role="group" aria-label="Quantity"><span>Quantity</span><div><button type="button" disabled={quantity === 1} onClick={() => setQuantity(quantity - 1)} aria-label="Decrease quantity">−</button><output>{quantity}</output><button type="button" disabled={quantity === MAX_QUANTITY} onClick={() => setQuantity(quantity + 1)} aria-label="Increase quantity">+</button></div></div>
          <form className="pincode-check" onSubmit={checkPincode}><label htmlFor="delivery-pincode">Check your pincode</label><div><input id="delivery-pincode" inputMode="numeric" maxLength="6" value={pincode} onChange={(event) => { setPincode(event.target.value.replace(/\D/g, "")); setPincodeMessage(""); }} placeholder="Enter 6-digit pincode"/><button type="submit">Check</button></div><small role="status">{pincodeMessage || "Free delivery on orders over ₹999, otherwise ₹99."}</small></form>
          <div className="product-buy-actions">
            <button type="button" className="button button-primary" aria-disabled={Boolean(adding)} onClick={addToBag}>{adding === "flying" ? "Adding…" : adding === "done" ? "Added to bag ✓" : "Add to cart"}</button>
            <button type="button" className="button product-buy-now" onClick={buyNow}>Buy now</button>
          </div>
          <button className={`product-save-button ${saved ? "is-saved" : ""}`} type="button" onClick={() => onToggleWish(product.name)}><Icon name="heart"/>{saved ? "Saved to wishlist" : "Save to wishlist"}</button>
        </div>
      </div>
      <section className="product-reviews"><p>Real customer feedback</p><h2>Reviews</h2><span>No customer reviews have been submitted for this product yet.</span></section>
      {others.length > 0 && (
        <section className="complete-look">
          <div className="section-head">
            <div><p>More to choose from</p><h2>More {kind}</h2></div>
            <Link className="see-all-type" to={shopUrl(category)}>See all {others.length + 1} {kind} →</Link>
          </div>
          <div className="product-grid">{others.map((other) => <ProductCard key={other.id} product={other} />)}</div>
        </section>
      )}
      <Pagination page={products.indexOf(product) + 1} pageCount={products.length} label="Browse products" onChange={(page) => navigate(productUrl(products[page - 1]))} />
      {guideOpen && (
        <Dialog className="size-guide-panel" label="Size guide" onClose={() => setGuideOpen(false)}>
          <DialogHead title="Size guide" onClose={() => setGuideOpen(false)} closeLabel="Close size guide" />
          <p>{product.name} comes in {sizes.join(", ")}.</p>
          <p>We don't have body measurements for this piece yet.</p>
          <Link to="/help/size-guide" onClick={() => setGuideOpen(false)}>See sizes for everything we sell</Link>
        </Dialog>
      )}
    </main>
  );
}

export function Missing() {
  return (
    <main className="info-page missing-page" id="top" tabIndex={-1}>
      <p className="shop-kicker">404</p>
      <h1>Page not found</h1>
      <p>This address doesn't lead anywhere. The page may have moved, or the link may have a typing mistake.</p>
      <div className="order-actions"><Link className="button button-primary" to={shopUrl()}>See the collection</Link><Link to="/">Go to the home page</Link></div>
    </main>
  );
}
