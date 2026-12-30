import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { BASE } from "./catalog.js";
import { flyToBag } from "./flyToBag.js";

// ---------------------------------------------------------------------------
// Garment cutouts for the rail, keyed by the product id in catalog.js.
// To hang another shirt, add a transparent image (collar centred) to
// public/ecommerce-assets/rail/ and list it here. `views` limits the close-up
// tabs to the photos that are large enough to show; leave it out to show all.
// ---------------------------------------------------------------------------
const cutout = (id) => `${BASE}/ecommerce-assets/rail/shirt-${id}.webp`;
const GARMENTS = {
  2: { image: cutout(2), color: "Sky blue" },
  40: { image: cutout(40), color: "Green plaid" },
  3: { image: cutout(3), color: "Natural" },
  31: { image: cutout(31), color: "Black" },
  12: { image: cutout(12), color: "Leaf print" },
  13: { image: cutout(13), color: "Navy check" },
  35: { image: cutout(35), color: "White", views: ["Front", "Side"] },
  36: { image: cutout(36), color: "Black", views: ["Front"] },
  14: { image: cutout(14), color: "White" },
};
const ORDER = ["2", "40", "3", "31", "12", "13", "35", "36", "14"];
const TABS = [
  ["All", "All"],
  ["Shirts", "Shirts"],
  ["T-Shirts", "T-Shirts"],
];
const SIZES = ["S", "M", "L", "XL", "XXL"];
const pad = (value) => String(value).padStart(2, "0");
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Hanger() {
  return (
    <svg className="hrail-hanger" viewBox="0 0 240 62" aria-hidden="true">
      <path d="M120 2v7M120 9 9 50q-6 6 3 7h216q9-1 3-7z" />
    </svg>
  );
}

// The active piece gets a wide slot and the others share what is left, so its
// neighbours slide apart to make room as it turns.
function layoutRail(width, count, active) {
  const front = clamp(width * 0.2, 190, 290);
  const minPitch = 62;
  const track = Math.max(width, front + (count - 1) * minPitch);
  const pitch = count > 1 ? Math.min((track - front) / (count - 1), 170) : 0;
  const start = (track - (front + pitch * (count - 1))) / 2;
  const slots = [];
  let x = start;
  for (let i = 0; i < count; i += 1) {
    const slot = i === active ? front : pitch;
    slots.push({ left: x, width: slot, center: x + slot / 2 });
    x += slot;
  }
  return { track, front, slots };
}

export function HangingRail({ products, onAdd, onOpenProduct }) {
  const scrollRef = useRef(null);
  const trackRef = useRef(null);
  const wasActiveRef = useRef(false);
  const lastPointerX = useRef(null);
  const garmentRefs = useRef({});
  const buttonRefs = useRef({});
  const [width, setWidth] = useState(0);
  const [tab, setTab] = useState("All");
  const [active, setActive] = useState(1);
  const [opened, setOpened] = useState(null); // { index, from }

  const pieces = ORDER.map((id) => products.find((product) => product.id === id))
    .filter((product) => product && GARMENTS[product.id])
    .filter((product) => tab === "All" || product.type === tab)
    .map((product) => ({ ...product, garment: GARMENTS[product.id] }));
  const activeIndex = Math.min(active, pieces.length - 1);
  const layout = layoutRail(width, pieces.length, activeIndex);

  useLayoutEffect(() => {
    const node = scrollRef.current;
    if (!node) return undefined;
    setWidth(node.clientWidth);
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const turnTo = (index) => {
    if (index !== activeIndex) setActive(index);
  };

  // Hit-test against the resting layout, not the moving garments. A piece that
  // is still sliding can then never steal the pointer and make the rail flicker.
  const handlePointerMove = (event) => {
    if (event.pointerType !== "mouse" || event.clientX === lastPointerX.current) return;
    lastPointerX.current = event.clientX;
    const x = event.clientX - trackRef.current.getBoundingClientRect().left;
    const index = layout.slots.findIndex((slot) => x >= slot.left && x < slot.left + slot.width);
    if (index >= 0) turnTo(index);
  };

  const open = (index) => {
    const rect = garmentRefs.current[pieces[index].id]?.getBoundingClientRect();
    setOpened({ index, from: rect ? { left: rect.left, top: rect.top, width: rect.width } : null });
  };

  const handleClick = (event, index) => {
    // Keyboard activation (detail 0) always acts on the piece that has focus.
    if (event.detail === 0 || wasActiveRef.current) open(index);
    else {
      turnTo(index);
      const node = scrollRef.current;
      if (node.scrollWidth > node.clientWidth) {
        const next = layoutRail(width, pieces.length, index);
        node.scrollTo({
          left: next.slots[index].center - node.clientWidth / 2,
          behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
      }
    }
  };

  const handleKeyDown = (event, index) => {
    const delta = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!delta) return;
    event.preventDefault();
    const next = pieces[(index + delta + pieces.length) % pieces.length];
    buttonRefs.current[next.id]?.focus();
  };

  const closeUp = () => {
    const id = pieces[opened.index]?.id;
    setOpened(null);
    buttonRefs.current[id]?.focus({ preventScroll: true });
  };

  return (
    <section className="hrail" id="the-rail" aria-labelledby="hrail-title">
      <div className="hrail-head">
        <div>
          <p className="hrail-kicker">Hanging now</p>
          <h2 id="hrail-title">The Rail</h2>
          <p className="hrail-sub">Point at a piece and it turns to face you. Tap it again to see it up close.</p>
        </div>
        <div className="hrail-tabs" role="group" aria-label="Filter the rail">
          {TABS.map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={tab === value ? "is-active" : ""}
              aria-pressed={tab === value}
              onClick={() => {
                setTab(value);
                setActive(value === "All" ? 1 : 0);
                scrollRef.current?.scrollTo({ left: 0 });
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="hrail-scroll" ref={scrollRef}>
        <div
          className="hrail-track"
          ref={trackRef}
          style={{ width: layout.track || "100%", "--front": `${layout.front}px` }}
          onPointerMove={handlePointerMove}
        >
          <span className="hrail-bar" aria-hidden="true" />
          {width > 0 && (
            <ul>
              {pieces.map((piece, index) => {
                const slot = layout.slots[index];
                const isActive = index === activeIndex;
                const pillShift =
                  clamp(slot.center, 160, Math.max(160, layout.track - 160)) - slot.center;
                return (
                  <li
                    key={piece.id}
                    className={`hrail-piece${isActive ? " is-active" : ""}`}
                    style={{
                      transform: `translate3d(${slot.center}px, 0, 0)`,
                      "--turn": `${index % 2 ? -64 : 64}deg`,
                      "--pill-shift": `${pillShift}px`,
                    }}
                  >
                    <button
                      type="button"
                      className="hrail-hit"
                      ref={(node) => { buttonRefs.current[piece.id] = node; }}
                      style={{ width: slot.width, left: -slot.width / 2 }}
                      aria-label={`${piece.name}, ${piece.price}. View up close`}
                      onPointerDown={() => { wasActiveRef.current = isActive; }}
                      onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) turnTo(index); }}
                      onClick={(event) => handleClick(event, index)}
                      onKeyDown={(event) => handleKeyDown(event, index)}
                    >
                      <span className="hrail-swing">
                        <span className="hrail-turn">
                          <Hanger />
                          <img
                            ref={(node) => { garmentRefs.current[piece.id] = node; }}
                            src={piece.garment.image}
                            alt=""
                            draggable="false"
                          />
                        </span>
                      </span>
                      <svg className="hrail-hook" viewBox="0 0 22 34" aria-hidden="true">
                        <path d="M4 11a7 7 0 1 1 9.500 6.500Q11 19 11 23v11" />
                      </svg>
                      <span className="hrail-tag">{piece.price}</span>
                    </button>
                    <div className="hrail-pill" aria-hidden={!isActive}>
                      <span>{piece.name}</span>
                      <button type="button" tabIndex={-1} onClick={() => open(index)}>View</button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {opened && (
        <RailCloseUp
          pieces={pieces}
          index={opened.index}
          from={opened.from}
          onStep={(delta) => {
            const next = (opened.index + delta + pieces.length) % pieces.length;
            setActive(next);
            setOpened({ index: next, from: null });
          }}
          onClose={closeUp}
          onAdd={onAdd}
          onOpenProduct={onOpenProduct}
        />
      )}
    </section>
  );
}

function RailCloseUp({ pieces, index, from, onStep, onClose, onAdd, onOpenProduct }) {
  const piece = pieces[index];
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const figureRef = useRef(null);
  const [size, setSize] = useState("");
  const [view, setView] = useState("Front");

  const views = (piece.galleryViews || ["Front"])
    .map((label, viewIndex) => ({ label, image: piece.images[viewIndex] }))
    .filter(({ label, image }) => image && (!piece.garment.views || piece.garment.views.includes(label)));
  const photo = view === "Front" ? null : views.find((entry) => entry.label === view)?.image;

  useEffect(() => {
    setSize("");
    setView("Front");
    // Stepping can remove the focused view tab; keep focus inside the dialog.
    if (!dialogRef.current?.contains(document.activeElement)) closeRef.current?.focus({ preventScroll: true });
  }, [piece.id]);

  // Lift the garment off the rail: it starts where it was hanging and swings
  // round to face the shopper as it grows.
  useLayoutEffect(() => {
    const node = figureRef.current;
    if (!node || prefersReducedMotion()) return undefined;
    const target = node.querySelector("img").getBoundingClientRect();
    const start = from
      ? { x: from.left + from.width / 2 - (target.left + target.width / 2), y: from.top - target.top, scale: from.width / target.width, rotateY: -38 }
      : { x: 0, y: 0, scale: 0.96, rotateY: -58, opacity: 0 };
    const tween = gsap.fromTo(
      node,
      { transformPerspective: 1200, transformOrigin: "50% 0%", ...start },
      { x: 0, y: 0, scale: 1, rotateY: 0, opacity: 1, duration: from ? 0.85 : 0.6, ease: "power3.out" },
    );
    return () => tween.kill();
    // Only a new piece replays the entrance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [piece.id]);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const root = document.documentElement;
    const previous = { overflow: root.style.overflow, padding: root.style.paddingRight };
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (scrollbar) root.style.paddingRight = `${scrollbar}px`;
    return () => {
      root.style.overflow = previous.overflow;
      root.style.paddingRight = previous.padding;
    };
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === "Escape") onClose();
    else if (event.key === "ArrowRight") onStep(1);
    else if (event.key === "ArrowLeft") onStep(-1);
    else if (event.key === "Tab") {
      const nodes = [...dialogRef.current.querySelectorAll("button:not(:disabled)")];
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="hrail-closeup"
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={piece.name}
      onKeyDown={handleKeyDown}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="hrail-closeup-inner">
        <div className="hrail-closeup-stage">
          <div className={`hrail-closeup-figure${photo ? " is-hidden" : ""}`} ref={figureRef}>
            <svg className="hrail-closeup-hook" viewBox="0 0 22 34" aria-hidden="true">
              <path d="M4 11a7 7 0 1 1 9.500 6.500Q11 19 11 23v11" />
            </svg>
            <Hanger />
            <img src={piece.garment.image} alt={`${piece.name}, front`} draggable="false" />
          </div>
          {photo && <img className="hrail-closeup-photo" key={photo} src={photo} alt={`${piece.name}, ${view.toLowerCase()}`} />}
        </div>

        <div className="hrail-closeup-info">
          <div className="hrail-closeup-top">
            <span>{pad(index + 1)} / {pad(pieces.length)}</span>
            <button type="button" ref={closeRef} onClick={onClose}>Close <span aria-hidden="true">×</span></button>
          </div>
          <p className="hrail-kicker">{piece.brand} · {piece.type}</p>
          <h3>{piece.name}</h3>
          <p className="hrail-closeup-price"><strong>{piece.price}</strong> · {piece.garment.color}</p>

          {views.length > 1 && (
            <div className="hrail-tabs" role="group" aria-label="Choose a view">
              {views.map(({ label }) => (
                <button type="button" key={label} className={view === label ? "is-active" : ""} aria-pressed={view === label} onClick={() => setView(label)}>{label}</button>
              ))}
            </div>
          )}

          <fieldset>
            <legend>Size</legend>
            {SIZES.map((option) => (
              <button type="button" key={option} className={size === option ? "is-active" : ""} aria-pressed={size === option} onClick={() => setSize(option)}>{option}</button>
            ))}
          </fieldset>

          <button
            type="button"
            className="hrail-closeup-add"
            disabled={!size}
            onClick={(event) => {
              const { garment, ...product } = piece;
              const shown = dialogRef.current.querySelector(".hrail-closeup-photo") || figureRef.current.querySelector("img");
              flyToBag(shown, event.currentTarget, () => onAdd({ ...product, selectedSize: size }), { cutout: !photo });
              onClose();
            }}
          >
            {size ? `Add to bag · ${piece.price}` : "Pick a size"}
          </button>

          <div className="hrail-closeup-foot">
            <button type="button" className="hrail-closeup-details" onClick={() => onOpenProduct(piece)}>Full details →</button>
            <span>
              <button type="button" onClick={() => onStep(-1)} aria-label="Previous piece">←</button>
              <button type="button" onClick={() => onStep(1)} aria-label="Next piece">→</button>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
