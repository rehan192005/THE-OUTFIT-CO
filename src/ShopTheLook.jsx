import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { BASE } from "./catalog.js";
import { flyToBag } from "./flyToBag.js";

gsap.registerPlugin(CustomEase);
// The shared timing curve: cubic-bezier(0.65, 0, 0.35, 1).
const STL_EASE = CustomEase.create("stlEase", "M0,0 C0.65,0 0.35,1 1,1");

// ---------------------------------------------------------------------------
// Your looks. `productId` links each piece to catalog.js (the
// component prefers live product data when `products` is passed; the embedded
// name/price/thumb are fallbacks). Hotspot x/y are % of the model image.
// ---------------------------------------------------------------------------
export const SHOP_THE_LOOKS = [
  {
    id: "look-01",
    word: "denim",
    label: "City essentials",
    line: "Oxford blue and charcoal, straight from the workweek into the weekend.",
    image: `${BASE}/ecommerce-assets/hero/web/model-01-cutout.webp`,
    alt: "Full-body model wearing a sky-blue Oxford cotton shirt, charcoal slim-fit jeans and black derby shoes",
    items: [
      { productId: "2", category: "Shirt", color: "Sky blue", hotspot: { x: 50, y: 26 }, name: "Oxford cotton shirt", price: 1499, thumb: `${BASE}/ecommerce-assets/products/web/2-small.webp` },
      { productId: "4", category: "Jeans", color: "Charcoal", hotspot: { x: 50, y: 56 }, name: "Slim fit jeans", price: 2599, thumb: `${BASE}/ecommerce-assets/products/web/4-small.webp` },
      { productId: "5", category: "Shoes", color: "Triple black", hotspot: { x: 53, y: 90 }, name: "Running sneakers", price: 2999, thumb: `${BASE}/ecommerce-assets/products/web/5-small.webp` },
    ],
  },
  {
    id: "look-02",
    word: "tailored",
    label: "Modern formal",
    line: "Crisp white shirting with charcoal tailoring — boardroom ready.",
    image: `${BASE}/ecommerce-assets/hero/web/model-02-formal-cutout.webp`,
    alt: "Full-body model wearing a crisp white formal shirt, charcoal tailored trousers and black derby shoes",
    items: [
      { productId: "14", category: "Shirt", color: "White", hotspot: { x: 50, y: 26 }, name: "Crisp white formal shirt", price: 1999, thumb: `${BASE}/ecommerce-assets/products/web/14-small.webp` },
      { productId: "10", category: "Trousers", color: "Charcoal", hotspot: { x: 50, y: 57 }, name: "Slim fit formal trousers", price: 1899, thumb: `${BASE}/ecommerce-assets/products/web/10-small.webp` },
      { productId: "37", category: "Shoes", color: "Black", hotspot: { x: 53, y: 90 }, name: "Raven black derby shoes", price: 4499, thumb: `${BASE}/ecommerce-assets/products/web/37-small.webp` },
    ],
  },
  {
    id: "look-03",
    word: "street",
    label: "Street ready",
    line: "Black tee, light denim and boots built for after dark.",
    image: `${BASE}/ecommerce-assets/hero/web/model-03-cutout.webp`,
    alt: "Full-body model wearing a black crew-neck T-shirt, light blue jeans and black ankle boots",
    items: [
      { productId: "31", category: "T-shirt", color: "Black", hotspot: { x: 50, y: 27 }, name: "Essential black crew-neck T-shirt", price: 1299, thumb: `${BASE}/ecommerce-assets/products/web/31-small.webp` },
      { productId: "32", category: "Jeans", color: "Light blue", hotspot: { x: 50, y: 58 }, name: "Relaxed straight-fit jeans", price: 2499, thumb: `${BASE}/ecommerce-assets/products/web/32-small.webp` },
      { productId: "33", category: "Boots", color: "Black", hotspot: { x: 53, y: 90 }, name: "Studded leather ankle boots", price: 3999, thumb: `${BASE}/ecommerce-assets/products/web/33-small.webp` },
    ],
  },
  {
    id: "look-04",
    word: "noir",
    label: "After hours",
    line: "Clean white layers over dark denim for the late shift.",
    image: `${BASE}/ecommerce-assets/hero/web/model-04-sneakers-cutout.webp`,
    alt: "Full-body model wearing a white long-sleeve T-shirt, dark jeans and white US Polo shoes",
    items: [
      { productId: "35", category: "T-shirt", color: "White", hotspot: { x: 50, y: 27 }, name: "Essential white crew-neck T-shirt", price: 1299, thumb: `${BASE}/ecommerce-assets/products/web/35-small.webp` },
      { productId: "39", category: "Jeans", color: "Dark denim", hotspot: { x: 50, y: 58 }, name: "Straight-fit pant", price: 2499, thumb: `${BASE}/ecommerce-assets/products/web/39-small.webp` },
      { productId: "38", category: "Shoes", color: "White", hotspot: { x: 69, y: 96 }, name: "US Polo shoes", price: 4499, thumb: `${BASE}/ecommerce-assets/products/web/38-small.webp` },
    ],
  },
  {
    id: "look-05",
    word: "plaid",
    label: "Weekend plaid",
    line: "Green plaid flannel over brown corduroy — relaxed, textured, everyday.",
    image: `${BASE}/ecommerce-assets/hero/web/model-05-plaid-cutout.webp`,
    alt: "Full-body model wearing a green and cream plaid flannel shirt, brown corduroy trousers and white sneakers",
    items: [
      { productId: "40", category: "Shirt", color: "Green plaid", hotspot: { x: 50, y: 27 }, name: "Green plaid long-sleeve shirt", price: 1899, thumb: `${BASE}/ecommerce-assets/products/web/40-small.webp` },
      { productId: "42", category: "Pants", color: "Brown", hotspot: { x: 50, y: 58 }, name: "Brown corduroy pants", price: 2499, thumb: `${BASE}/ecommerce-assets/products/web/42-small.webp` },
      { productId: "43", category: "Shoes", color: "Beige & white", hotspot: { x: 83, y: 95 }, name: "Cantabil beige colourblock casual sneakers", price: 2499, thumb: `${BASE}/ecommerce-assets/products/web/43-small.webp` },
    ],
  },
];

const inr = (value) => `₹${Number(value).toLocaleString("en-IN")}`;
const pad = (value) => String(value + 1).padStart(2, "0");
const digits = (value) => Number(String(value ?? "").replace(/[^\d]/g, "")) || 0;

// Depth-of-field stops by distance from centre, interpolated every frame so
// the glide pulls focus continuously (no jumps, no fade-in/out swaps).
const SCALE_STOPS = [[0, 1], [1, 0.84], [2, 0.68], [3, 0.57], [4, 0.5]];
const BLUR_STOPS = [[0, 0], [1, 3], [2, 7], [3, 11], [4, 14]];
const OPACITY_STOPS = [[0, 1], [1, 0.75], [2, 0.45], [3, 0.16], [4, 0]];
function interp(distance, stops) {
  if (distance <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i += 1) {
    if (distance <= stops[i][0]) {
      const [x0, y0] = stops[i - 1];
      const [x1, y1] = stops[i];
      return y0 + ((y1 - y0) * (distance - x0)) / (x1 - x0);
    }
  }
  return stops[stops.length - 1][1];
}
const depthStyle = (distance) => ({
  scale: interp(distance, SCALE_STOPS),
  blur: interp(distance, BLUR_STOPS),
  opacity: interp(distance, OPACITY_STOPS),
});

export function ShopTheLook({ looks = SHOP_THE_LOOKS, products = [], onAddItems }) {
  const sectionRef = useRef(null);
  const cameraRef = useRef(null);
  const trackRef = useRef(null);
  const drawerRef = useRef(null);
  const shopBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const copyRefs = useRef({});
  const figureRefs = useRef({});
  const metricsRef = useRef(null);
  const detailRef = useRef(false);
  const activeItemRef = useRef(null);
  const activeIndexRef = useRef(0);
  // Continuous glide position in look units (fractional while moving).
  // At rest it is normalized to 0..n-1; three track copies make wraps seamless.
  const virtualRef = useRef({ v: 0 });
  const tweenRef = useRef(null);
  const touchStartRef = useRef(null);
  const wordTimerRef = useRef(null);
  const flyingRef = useRef(new Set()); // presses already on their way to the bag

  const [activeIndex, setActiveIndex] = useState(0);
  const [detail, setDetail] = useState(false);
  const [activeItem, setActiveItem] = useState(null);
  const [fadingWord, setFadingWord] = useState(null);
  const [addedKeys, setAddedKeys] = useState([]);
  const [reducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const n = looks.length;
  const look = looks[activeIndex];
  const items = look.items.map((item) => {
    const product = products.find((entry) => entry.id === item.productId);
    return {
      ...item,
      product: product || null,
      name: product?.name || item.name,
      price: product ? digits(product.price) : item.price,
      thumb: product?.thumb || item.thumb,
    };
  });
  const lookTotal = items.reduce((sum, item) => sum + item.price, 0);
  const zoomDuration = reducedMotion ? 0 : 0.8;
  const panDuration = reducedMotion ? 0 : 0.6;

  // --- Lineup track ---------------------------------------------------------
  const copyPosition = (copyId) => {
    const setIdx = Math.floor(copyId / n);
    const lookIdx = copyId % n;
    return (setIdx - 1) * n + lookIdx;
  };

  const updateLineup = () => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const sample = copyRefs.current[n]; // a primary-set copy: layout width
    if (!section || !track || !sample) return;
    const copyW = sample.offsetWidth;
    if (!copyW) return;
    const v = virtualRef.current.v;
    const offsetX = section.clientWidth / 2 - ((v + n) * copyW + copyW / 2);
    track.style.transform = `translate3d(${offsetX}px, 0, 0)`;
    for (let copyId = 0; copyId < n * 3; copyId += 1) {
      const el = copyRefs.current[copyId];
      if (!el) continue;
      const d = Math.abs(copyPosition(copyId) - v);
      const style = depthStyle(d);
      el.style.transform = `scale(${style.scale})`;
      el.style.filter = `blur(${style.blur}px)`;
      el.style.opacity = String(style.opacity);
      el.style.zIndex = String(30 - Math.round(d * 10));
    }
  };

  const settleGlide = () => {
    if (tweenRef.current) tweenRef.current.progress(1);
  };

  const normalizeVirtual = () => {
    virtualRef.current.v = ((virtualRef.current.v % n) + n) % n;
  };

  const goTo = (target) => {
    if (detailRef.current) return;
    settleGlide();
    const targetIdx = ((target % n) + n) % n;
    const current = activeIndexRef.current;
    let delta = targetIdx - current;
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;
    if (delta === 0) return;

    window.clearTimeout(wordTimerRef.current);
    setFadingWord(looks[current].word);
    wordTimerRef.current = window.setTimeout(() => setFadingWord(null), 900);

    activeIndexRef.current = targetIdx;
    setActiveIndex(targetIdx);

    const endV = virtualRef.current.v + delta;
    if (reducedMotion) {
      virtualRef.current.v = endV;
      normalizeVirtual();
      updateLineup();
      return;
    }
    tweenRef.current = gsap.to(virtualRef.current, {
      v: endV,
      duration: Math.abs(delta) * 0.95,
      ease: STL_EASE,
      overwrite: "auto",
      onUpdate: updateLineup,
      onComplete: () => {
        tweenRef.current = null;
        normalizeVirtual();
        updateLineup();
      },
    });
  };

  const stepLook = (delta) => goTo(activeIndexRef.current + delta);

  // --- Detail camera ----------------------------------------------------------
  const measureBase = () => {
    const section = sectionRef.current;
    const figure = figureRefs.current[activeIndexRef.current];
    if (!section || !figure) return null;
    if (detailRef.current) gsap.set(cameraRef.current, { x: 0, y: 0, scale: 1 });
    const s = section.getBoundingClientRect();
    const f = figure.getBoundingClientRect();
    metricsRef.current = {
      stageW: s.width,
      stageH: s.height,
      figLeft: f.left - s.left,
      figTop: f.top - s.top,
      figW: f.width,
      figH: f.height,
    };
    return metricsRef.current;
  };

  const cameraTarget = (itemIndex) => {
    const m = metricsRef.current;
    if (!m) return { x: 0, y: 0, scale: 1 };
    const scale = 2;
    const isMobile = window.matchMedia("(max-width: 760px)").matches;
    const drawerW = isMobile ? 0 : drawerRef.current?.offsetWidth || m.stageW * 0.27;
    const drawerH = isMobile ? drawerRef.current?.offsetHeight || m.stageH * 0.48 : 0;
    const targetX = isMobile ? m.stageW / 2 : (m.stageW - drawerW) / 2;
    const targetY = isMobile ? (m.stageH - drawerH) / 2 : m.stageH / 2;
    const point = itemIndex == null ? { x: 50, y: 50 } : items[itemIndex].hotspot;
    const itemX = m.figLeft + (point.x / 100) * m.figW;
    const itemY = m.figTop + (point.y / 100) * m.figH;
    const ox = m.stageW / 2;
    const oy = m.stageH / 2;
    let x = targetX - (ox + (itemX - ox) * scale);
    let y = targetY - (oy + (itemY - oy) * scale);
    const topFinal = oy + (m.figTop - oy) * scale + y;
    const bottomFinal = oy + (m.figTop + m.figH - oy) * scale + y;
    if (topFinal > m.stageH * 0.38) y -= topFinal - m.stageH * 0.38;
    if (bottomFinal < m.stageH * 0.5) y += m.stageH * 0.5 - bottomFinal;
    if (topFinal < -m.stageH * 1.15) y += -m.stageH * 1.15 - topFinal;
    return { x, y, scale };
  };

  const applyCamera = (itemIndex, duration) => {
    if (!cameraRef.current) return;
    gsap.to(cameraRef.current, {
      ...cameraTarget(itemIndex),
      duration,
      ease: STL_EASE,
      overwrite: "auto",
    });
  };

  const setCopiesDetail = (on, duration) => {
    const v = virtualRef.current.v;
    for (let copyId = 0; copyId < n * 3; copyId += 1) {
      const el = copyRefs.current[copyId];
      if (!el) continue;
      const isCenter = Math.abs(copyPosition(copyId) - v) < 0.01;
      if (on) {
        if (!isCenter) {
          gsap.to(el, { opacity: 0, filter: "blur(18px)", duration, ease: STL_EASE, overwrite: "auto" });
        }
      } else {
        const style = depthStyle(Math.abs(copyPosition(copyId) - v));
        gsap.to(el, {
          scale: style.scale,
          opacity: style.opacity,
          filter: `blur(${style.blur}px)`,
          duration,
          ease: STL_EASE,
          overwrite: "auto",
        });
      }
    }
    if (!on) gsap.delayedCall(duration, () => { if (!detailRef.current) updateLineup(); });
  };

  const openDetail = () => {
    if (detailRef.current) return;
    settleGlide();
    measureBase();
    detailRef.current = true;
    activeItemRef.current = null;
    setDetail(true);
    setActiveItem(null);
    requestAnimationFrame(() => applyCamera(null, zoomDuration));
    setCopiesDetail(true, zoomDuration);
    window.setTimeout(() => closeBtnRef.current?.focus({ preventScroll: true }), 60);
  };

  const closeDetail = () => {
    if (!detailRef.current) return;
    detailRef.current = false;
    activeItemRef.current = null;
    setDetail(false);
    setActiveItem(null);
    gsap.to(cameraRef.current, {
      x: 0, y: 0, scale: 1, duration: zoomDuration, ease: STL_EASE, overwrite: "auto",
    });
    setCopiesDetail(false, zoomDuration);
    shopBtnRef.current?.focus({ preventScroll: true });
  };

  const selectItem = (index) => {
    activeItemRef.current = index;
    setActiveItem(index);
    if (detailRef.current) applyCamera(index, panDuration);
  };

  const handleCopyClick = (copyId, lookIdx) => {
    if (detailRef.current) return;
    if (Math.abs(copyPosition(copyId) - virtualRef.current.v) < 0.5) openDetail();
    else goTo(lookIdx);
  };

  // --- Bag ----------------------------------------------------------------------
  const toBagItem = (item, index) =>
    item.product || {
      id: `${look.id}-${index}`,
      name: item.name,
      brand: "The Outfit Co",
      type: item.category,
      price: inr(item.price),
      color: item.color,
      images: [item.thumb],
    };

  const flashAdded = (key) => {
    setAddedKeys((keys) => [...keys, key]);
    window.setTimeout(() => setAddedKeys((keys) => keys.filter((entry) => entry !== key)), 1600);
  };

  const addItem = (event, item, index) => {
    event.stopPropagation();
    const key = `${look.id}-${index}`;
    if (flyingRef.current.has(key)) return;
    flyingRef.current.add(key);
    const photo = event.currentTarget.closest(".stl-row")?.querySelector("img");
    flyToBag(photo, event.currentTarget, () => {
      window.setTimeout(() => flyingRef.current.delete(key), 600); // a double press adds once
      onAddItems?.([toBagItem(item, index)]);
      flashAdded(key);
    });
  };

  const addFullLook = (event) => {
    if (flyingRef.current.has(look.id)) return;
    flyingRef.current.add(look.id);
    const photos = [...drawerRef.current.querySelectorAll(".stl-row img")];
    flyToBag(photos, event.currentTarget, () => {
      window.setTimeout(() => flyingRef.current.delete(look.id), 600); // a double press adds once
      onAddItems?.(items.map(toBagItem));
      items.forEach((_, index) => flashAdded(`${look.id}-${index}`));
    });
  };

  // --- Effects --------------------------------------------------------------------
  useEffect(() => {
    gsap.set(cameraRef.current, { transformOrigin: "50% 50%" });
    const raf = requestAnimationFrame(updateLineup);
    if (!reducedMotion) {
      gsap.fromTo(cameraRef.current, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: STL_EASE });
    }
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof ResizeObserver === "undefined") return undefined;
    let timer;
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (detailRef.current) {
          measureBase();
          applyCamera(activeItemRef.current, 0);
        } else {
          updateLineup();
        }
      }, 120);
    });
    observer.observe(section);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (!detailRef.current) return;
      if (event.key === "Escape") {
        closeDetail();
      } else if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(event.key)) {
        event.preventDefault();
        const delta = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
        const current = activeItemRef.current ?? 0;
        selectItem((current + delta + items.length) % items.length);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, products]);

  const onSectionKeyDown = (event) => {
    if (detailRef.current) return;
    if (event.key === "ArrowRight") stepLook(1);
    if (event.key === "ArrowLeft") stepLook(-1);
  };

  // --- Render -----------------------------------------------------------------------
  return (
    <section
      ref={sectionRef}
      className={`stl-hero${detail ? " is-detail" : ""}`}
      aria-label="Shop the look"
      onKeyDown={onSectionKeyDown}
      onTouchStart={(event) => {
        touchStartRef.current = detail ? null : event.touches[0].clientX;
      }}
      onTouchEnd={(event) => {
        if (touchStartRef.current == null) return;
        const dx = event.changedTouches[0].clientX - touchStartRef.current;
        touchStartRef.current = null;
        if (Math.abs(dx) > 48) stepLook(dx < 0 ? 1 : -1);
      }}
    >
      <div className="stl-words" aria-hidden="true">
        {fadingWord && <span className="stl-word stl-word--out">{fadingWord}</span>}
        <span className="stl-word" key={look.id}>{look.word}</span>
      </div>
      <div className="stl-dim" aria-hidden="true" />

      <div className="stl-camera" ref={cameraRef}>
        <div className="stl-world">
          <div className="stl-floor-glow" aria-hidden="true" />
          <div className="stl-floor-line" aria-hidden="true" />

          <div className="stl-track" ref={trackRef}>
            {[0, 1, 2].map((setIdx) =>
              looks.map((entry, lookIdx) => {
                const copyId = setIdx * n + lookIdx;
                const isPrimary = setIdx === 1;
                const isCenterPrimary = isPrimary && lookIdx === activeIndex;
                return (
                  <div
                    key={copyId}
                    ref={(node) => { copyRefs.current[copyId] = node; }}
                    className="stl-copy"
                    data-set={setIdx}
                    onClick={() => handleCopyClick(copyId, lookIdx)}
                  >
                    <div
                      className="stl-figure"
                      ref={isPrimary ? (node) => { figureRefs.current[lookIdx] = node; } : undefined}
                    >
                      {isPrimary ? (
                        <button
                          type="button"
                          className="stl-model-btn"
                          onClick={(event) => {
                            event.stopPropagation();
                            handleCopyClick(copyId, lookIdx);
                          }}
                          aria-label={
                            isCenterPrimary
                              ? `${entry.label}, look ${pad(lookIdx)} of ${pad(n - 1)}. View look details`
                              : `Show ${entry.label}, look ${pad(lookIdx)}`
                          }
                          aria-current={isCenterPrimary ? "true" : undefined}
                        >
                          <img src={entry.image} alt={isCenterPrimary && !detail ? entry.alt : ""} draggable="false" />
                        </button>
                      ) : (
                        <img className="stl-model-img" src={entry.image} alt="" draggable="false" aria-hidden="true" />
                      )}

                      {isPrimary &&
                        entry.items.map((item, itemIndex) => (
                          <button
                            key={item.productId}
                            type="button"
                            tabIndex={isCenterPrimary && detail ? 0 : -1}
                            className={`stl-hotspot${detail && isCenterPrimary && activeItem === itemIndex ? " is-active" : ""}${
                              item.hotspot.x > 62 ? " stl-hotspot--left-pill" : ""
                            }`}
                            style={{ left: `${item.hotspot.x}%`, top: `${item.hotspot.y}%` }}
                            onMouseEnter={() => selectItem(itemIndex)}
                            onFocus={() => selectItem(itemIndex)}
                            onClick={(event) => {
                              event.stopPropagation();
                              selectItem(itemIndex);
                            }}
                            aria-label={`View ${items[itemIndex]?.name || item.name}`}
                            aria-pressed={activeItem === itemIndex}
                          >
                            {itemIndex + 1}
                            <span className="stl-hotspot-pill">{items[itemIndex]?.name || item.name}</span>
                          </button>
                        ))}
                    </div>
                  </div>
                );
              }),
            )}
          </div>
        </div>
      </div>

      <div className="stl-bar">
        <div className="stl-bar-copy">
          <p className="stl-label">
            Winter drop 2026 · Look {pad(activeIndex)} / {pad(n - 1)}
          </p>
          <h1 className="stl-headline">Five looks, one floor.</h1>
          <p className="stl-subline">{look.line}</p>
        </div>

        <div className="stl-thumbs" role="group" aria-label="Choose a look">
          <button type="button" className="stl-arrow" onClick={() => stepLook(-1)} aria-label="Previous look">
            ←
          </button>
          {looks.map((entry, index) => (
            <button
              key={entry.id}
              type="button"
              className={`stl-thumb${index === activeIndex ? " is-active" : ""}`}
              onClick={() => goTo(index)}
              aria-label={`Look ${pad(index)}: ${entry.label}`}
              aria-current={index === activeIndex ? "true" : undefined}
            >
              <img src={entry.image} alt="" draggable="false" />
            </button>
          ))}
          <button type="button" className="stl-arrow" onClick={() => stepLook(1)} aria-label="Next look">
            →
          </button>
        </div>

        <button type="button" ref={shopBtnRef} className="stl-shop-btn" onClick={openDetail}>
          Shop this look · {items.length} pieces
        </button>
      </div>

      <aside
        ref={drawerRef}
        className={`stl-drawer${detail ? " is-open" : ""}`}
        role="dialog"
        aria-modal="false"
        aria-label={`${look.label} — in this look`}
        aria-hidden={!detail}
      >
        <div className="stl-drawer-head">
          <h2>In this look</h2>
          <button
            type="button"
            ref={closeBtnRef}
            className="stl-close"
            onClick={closeDetail}
            aria-label="Close look details"
          >
            ×
          </button>
        </div>

        <ol className="stl-rows">
          {items.map((item, index) => {
            const key = `${look.id}-${index}`;
            const isActive = activeItem === index;
            return (
              <li key={key}>
                <div
                  className={`stl-row${isActive ? " is-active" : ""}`}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isActive}
                  aria-label={`${item.name}, ${inr(item.price)}. View this piece on the model`}
                  onMouseEnter={() => selectItem(index)}
                  onFocus={() => selectItem(index)}
                  onClick={() => selectItem(index)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      selectItem(index);
                    }
                  }}
                >
                  <span className="stl-row-num">{pad(index)}</span>
                  <img src={item.thumb} alt="" draggable="false" />
                  <span className="stl-row-info">
                    <small>{item.category}</small>
                    <strong>{item.name}</strong>
                    <span>
                      {inr(item.price)} · {item.color}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="stl-add"
                    onClick={(event) => addItem(event, item, index)}
                    aria-label={`Add ${item.name} to bag`}
                  >
                    {addedKeys.includes(key) ? "✓" : "+"}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="stl-drawer-foot">
          <p>
            <span>Complete the look</span>
          </p>
          <button type="button" className="stl-add-all" onClick={addFullLook}>
            Add full look · {inr(lookTotal)}
          </button>
        </div>
      </aside>
    </section>
  );
}
