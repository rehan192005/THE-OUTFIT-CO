import { lazy, Suspense, useRef, useState } from "react";
import { HangingRail } from "./HangingRail.jsx";
import { ShopTheLook } from "./ShopTheLook.jsx";
import { products, saleIsOn, sizeOptions, store } from "./catalog.js";
import { productUrl, shopUrl } from "./pages.js";
import { Link, navigate } from "./router.jsx";

export function TheRack({ products, onOpen }) {
  const featured = products.slice(0, 8);
  const [rotation, setRotation] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);
  const dragged = useRef(false);
  const startDrag = (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    drag.current = { x: event.clientX, rotation };
    dragged.current = false;
  };
  const moveDrag = (event) => {
    if (!drag.current) return;
    const delta = event.clientX - drag.current.x;
    if (!dragged.current) {
      if (Math.abs(delta) <= 5) return;
      // Take over the pointer only once it is a real drag. Doing it on press
      // sends the click to the rack instead of the product under the pointer.
      dragged.current = true;
      setDragging(true);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    setRotation(drag.current.rotation + delta * 0.48);
  };
  const endDrag = () => { drag.current = null; setDragging(false); };
  return <section className="experience-section rack-section" id="the-rack" aria-labelledby="rack-title">
    <div className="experience-heading rack-heading"><p>OBJECTS IN MOTION</p><h2 id="rack-title">The Rack</h2><span>Turn the edit. Find your piece.</span></div>
    <div className={`rack-stage ${dragging ? "is-dragging" : ""}`} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
      <div className="rack-ring" style={{ transform: `rotateY(${rotation}deg)` }}>
        {featured.map((product, index) => <button type="button" className="rack-piece" key={product.id} style={{ transform: `rotateY(${index * (360 / featured.length)}deg) translateZ(var(--rack-radius))` }} onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setRotation(-index * (360 / featured.length)); }} onClick={(event) => { if (!dragged.current || event.detail === 0) onOpen(product); }}>
          <img src={product.thumb} alt="" loading="lazy"/><span>{product.name}</span><small>{product.price}</small>
        </button>)}
      </div>
    </div>
    <p className="rack-instruction">DRAG TO ROTATE <span>·</span> SELECT A PIECE TO VIEW</p>
  </section>;
}

// Shows only the details that are filled in at the top of catalog.js
export function StoreContact() {
  if (!store.address && !store.whatsapp) return null;
  return (
    <section className="store-contact-section" aria-label="Visit and contact The Outfit Co">
      {store.address && <div className="store-location-card"><p>COME BY</p><h2>Find us in person.</h2><strong>{store.address}</strong>{store.mapUrl && <a className="button store-location-button" href={store.mapUrl} target="_blank" rel="noreferrer">Open in Maps</a>}</div>}
      {store.whatsapp && <div className="wholesale-card"><p>FOR YOUR BUSINESS</p><h2>Better together,<br/>by the dozen.</h2><span>Wholesale enquiries and bulk orders.</span><a className="button wholesale-button" href={`https://wa.me/${store.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">Message us on WhatsApp</a></div>}
    </section>
  );
}

// THE FIT ROOM shows only in the local preview (npm run dev). Change this to
// true once the photo rights are confirmed; until then `npm run build` leaves
// the section and its photos out of the live site completely.
const FIT_ROOM_LIVE = false;
const FitRoomSection = FIT_ROOM_LIVE || import.meta.env.DEV ? lazy(() => import("./fitroom/FitRoomSection")) : null;

const openProduct = (product) => navigate(productUrl(product));

export function Home({ onAdd }) {
  return (
    <main id="top" tabIndex={-1}>
      <ShopTheLook products={products} onAddItems={onAdd} />
      <HangingRail products={products} onAdd={(product) => onAdd([product])} onOpenProduct={openProduct} />
      {FitRoomSection && (
        <Suspense fallback={null}>
          <FitRoomSection products={products} sizesFor={sizeOptions} onAdd={(product) => onAdd([product])} onOpenProduct={openProduct} />
        </Suspense>
      )}
      <TheRack products={products} onOpen={openProduct} />
      {/* Becomes the sale by itself once a product in catalog.js has an oldPrice */}
      <section className="sale-band" id="sale">
        <p className="sale-label">{saleIsOn ? "End of season sale" : "The full collection"}</p>
        <h2>{saleIsOn ? "Explore the seasonal edit" : `All ${products.length} pieces in one place`}</h2>
        <p>{saleIsOn ? "Selected pieces at a lower price." : "Shirts, T-shirts, pants, shoes and watches."}</p>
        <Link className="button button-light" to={shopUrl(saleIsOn ? "Sale" : "All")}>{saleIsOn ? "Shop the sale" : "Shop everything"}</Link>
      </section>
      <StoreContact />
    </main>
  );
}
