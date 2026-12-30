import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { flyToBag } from "../flyToBag";
import { WAIST_SIZES } from "./pants";
import { placePair, wrap } from "./lineup";

gsap.registerPlugin(CustomEase);
// The hero's timing curve: cubic-bezier(0.65, 0, 0.35, 1).
const GLIDE = CustomEase.create("fitrGlide", "M0,0 C0.65,0 0.35,1 1,1");
const PHONE = "(max-width: 760px)";
const matches = (query) => window.matchMedia(query).matches;
const reducedMotion = () => matches("(prefers-reduced-motion: reduce)");
const pad = (value) => String(value).padStart(2, "0");
const lastWord = (text) => text.split(" ").pop().toLowerCase();

export default function FitRoom({ pants, sizesFor, onAdd, onOpenProduct }) {
  const count = pants.length;
  const stageRef = useRef(null);
  const headingRef = useRef(null);
  const pieceRefs = useRef([]);
  const buttonRefs = useRef([]);
  const imageRefs = useRef([]);
  // What is drawn: `position` is the pair in the middle (fractional while moving)
  // and `open` is how far the panel has opened. GSAP changes both, draw() shows them.
  const scene = useRef({ position: 0, open: 0 });
  const goal = useRef(0); // the pair we're heading for; keeps counting past the ends
  const box = useRef({ width: 0, phone: false });
  const drag = useRef(null);
  const dragged = useRef(false);
  const addTimer = useRef(0);
  const wordTimer = useRef(0);
  const [front, setFront] = useState(0);
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(() => matches(PHONE));
  const [size, setSize] = useState("");
  const [adding, setAdding] = useState(""); // "", "flying" or "done"
  const [oldWord, setOldWord] = useState("");

  const item = pants[front];
  const wordFor = (entry, isOpen) => lastWord((isOpen && entry.fit) || entry.color);
  const word = wordFor(item, open);

  const draw = () => {
    if (!box.current.width) return;
    pieceRefs.current.forEach((node, index) => {
      if (!node) return;
      const place = placePair({ index, count, ...scene.current, ...box.current });
      node.style.transform = `translate3d(${place.x}px, 0, 0) scale(${place.scale})`;
      node.style.opacity = place.opacity;
      node.style.visibility = place.opacity < 0.01 ? "hidden" : "visible";
      node.style.zIndex = place.zIndex;
      imageRefs.current[index].style.filter = place.blur < 0.05 ? "none" : `blur(${place.blur}px)`;
    });
  };

  useLayoutEffect(() => {
    const measure = () => {
      box.current = { width: stageRef.current.clientWidth, phone: matches(PHONE) };
      setPhone(box.current.phone);
      draw();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stageRef.current);
    return () => observer.disconnect();
    // draw() only reads refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const current = scene.current;
    return () => {
      gsap.killTweensOf(current);
      window.clearTimeout(addTimer.current);
      window.clearTimeout(wordTimer.current);
    };
  }, []);

  const swapWord = (next) => {
    if (next === word) return;
    setOldWord(word);
    window.clearTimeout(wordTimer.current);
    wordTimer.current = window.setTimeout(() => setOldWord(""), 900);
  };

  const animate = (values, duration) => {
    gsap.to(scene.current, { ...values, duration: reducedMotion() ? 0 : duration, ease: GLIDE, overwrite: "auto", onUpdate: draw, onComplete: draw });
  };

  // Glide the whole line until pair number `next` stands in the middle
  const glideTo = (next) => {
    const index = wrap(next, count);
    goal.current = next;
    const distance = Math.abs(next - scene.current.position);
    animate({ position: next }, Math.min(1.9, Math.max(0.45, distance * 0.95)));
    if (index === front) return;
    swapWord(wordFor(pants[index], open));
    setFront(index);
    setSize("");
    setAdding("");
  };
  const step = (delta) => glideTo(goal.current + delta);
  const glideToIndex = (index) => {
    const delta = wrap(index - goal.current + count / 2, count) - count / 2;
    glideTo(goal.current + delta);
  };

  const openPanel = () => {
    if (open) return;
    swapWord(wordFor(item, true));
    setOpen(true);
    setSize("");
    setAdding("");
    animate({ open: 1 }, 0.8);
  };
  useEffect(() => {
    if (open) headingRef.current?.focus({ preventScroll: true });
  }, [open]);

  const closePanel = () => {
    swapWord(wordFor(item, false));
    setOpen(false);
    animate({ open: 0 }, 0.8);
    window.requestAnimationFrame(() => buttonRefs.current[front]?.focus({ preventScroll: true }));
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape" && open) { event.stopPropagation(); closePanel(); return; }
    const delta = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!delta) return;
    event.preventDefault();
    const onPiece = buttonRefs.current.includes(document.activeElement);
    step(delta);
    if (onPiece) buttonRefs.current[wrap(goal.current, count)]?.focus({ preventScroll: true });
  };

  // Drag or swipe: the line follows the hand, then settles on the nearest pair
  const gap = () => box.current.width * (box.current.phone ? 0.47 : 0.22);
  const handlePointerDown = (event) => {
    dragged.current = false;
    if (event.button !== 0 || event.target.closest(".fitr-steps")) return;
    drag.current = { x: event.clientX, from: null, last: event.clientX, time: event.timeStamp, speed: 0 };
  };
  const handlePointerMove = (event) => {
    const hand = drag.current;
    if (!hand) return;
    if (event.pointerType === "mouse" && event.buttons === 0) { endDrag(); return; }
    if (hand.from === null) {
      if (Math.abs(event.clientX - hand.x) < 8) return;
      gsap.killTweensOf(scene.current, "position");
      hand.from = scene.current.position;
      hand.x = event.clientX;
      dragged.current = true;
      stageRef.current.setPointerCapture(event.pointerId);
      stageRef.current.classList.add("is-dragging");
    }
    const elapsed = Math.max(1, event.timeStamp - hand.time);
    hand.speed = hand.speed * 0.6 + ((event.clientX - hand.last) / elapsed) * 0.4;
    hand.last = event.clientX;
    hand.time = event.timeStamp;
    scene.current.position = hand.from - (event.clientX - hand.x) / gap();
    draw();
  };
  const endDrag = () => {
    const hand = drag.current;
    drag.current = null;
    if (!hand || hand.from === null) return;
    stageRef.current.classList.remove("is-dragging");
    const flick = Math.abs(hand.speed) > 0.35 ? -Math.sign(hand.speed) * 0.45 : 0;
    glideTo(Math.round(scene.current.position + flick));
  };

  const addToBag = (event) => {
    if (!size || adding) return; // a double press adds one item
    const chosen = { ...item.product, selectedSize: size };
    setAdding("flying");
    flyToBag(imageRefs.current[front], event.currentTarget, () => {
      onAdd(chosen);
      setAdding((state) => (state === "flying" ? "done" : state));
      window.clearTimeout(addTimer.current);
      addTimer.current = window.setTimeout(() => setAdding((state) => (state === "done" ? "" : state)), 1600);
    }, { cutout: true });
  };

  const sizes = WAIST_SIZES || sizesFor(item.product);
  const addLabel = !size ? "Pick a size"
    : adding === "flying" ? "Adding…"
      : adding === "done" ? "Added to bag ✓"
        : `Add to bag · ${item.product.price}`;
  const arrow = (delta) => (
    <button type="button" className="fitr-arrow" onClick={() => step(delta)} aria-label={delta < 0 ? "Previous pair" : "Next pair"}>{delta < 0 ? "←" : "→"}</button>
  );

  return (
    <div className={`fitr-room${open ? " is-picked" : ""}`} onKeyDown={handleKeyDown}>
      <p className="fitr-status" aria-live="polite">{`${item.product.name}, ${item.product.price}. Pair ${front + 1} of ${count}`}</p>
      <div
        className="fitr-stage"
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="fitr-words" aria-hidden="true">
          {oldWord && <span className="fitr-word fitr-word--out">{oldWord}</span>}
          <span className="fitr-word" key={word}>{word}</span>
        </div>
        <span className="fitr-floor" aria-hidden="true" />
        <ul>
          {pants.map((entry, index) => (
            <li key={entry.id} className={index === front ? "is-front" : ""} ref={(node) => { pieceRefs.current[index] = node; }} inert={open}>
              <button
                type="button"
                className="fitr-piece"
                ref={(node) => { buttonRefs.current[index] = node; }}
                tabIndex={index === front ? 0 : -1}
                aria-label={`${entry.product.name}, ${entry.product.price}. ${index === front ? "Choose" : "Show"} this pair`}
                onClick={(event) => {
                  if (dragged.current && event.detail !== 0) return; // detail 0 = keyboard
                  if (index === front) openPanel();
                  else glideToIndex(index);
                }}
              >
                <img ref={(node) => { imageRefs.current[index] = node; }} src={entry.photo} alt="" draggable="false" />
                <span className="fitr-tag">{entry.product.price}</span>
                {entry.replacePhoto && <span className="fitr-note">Replace photo</span>}
              </button>
            </li>
          ))}
        </ul>
        {phone && <div className="fitr-steps">{arrow(-1)}{arrow(1)}</div>}
      </div>

      <div className="fitr-bar">
        <div className="fitr-now">
          <p className="fitr-kicker">Pair {pad(front + 1)} / {pad(count)}</p>
          <strong>{item.product.name}</strong>
        </div>
        <div className="fitr-thumbs" role="group" aria-label="Choose a pair">
          {!phone && arrow(-1)}
          {pants.map((entry, index) => (
            <button
              type="button"
              key={entry.id}
              className={`fitr-thumb${index === front ? " is-active" : ""}`}
              aria-label={entry.product.name}
              aria-current={index === front ? "true" : undefined}
              onClick={() => glideToIndex(index)}
            >
              <img src={entry.photo} alt="" draggable="false" />
            </button>
          ))}
          {!phone && arrow(1)}
        </div>
        <button type="button" className="button button-primary fitr-choose" onClick={openPanel}>Choose this pair</button>
      </div>

      {open && (
        <div className="fitr-panel" role="region" aria-label="Chosen pants">
          <button type="button" className="fitr-back" onClick={closePanel}><span aria-hidden="true">←</span> Back to all pants</button>
          <p className="fitr-kicker">{item.product.brand} · {item.product.type}{item.view ? ` · ${item.view} view` : ""}</p>
          <h3 ref={headingRef} tabIndex={-1}>{item.product.name}</h3>
          <p className="fitr-price">{item.product.price}</p>
          <dl>
            {item.fit && <div><dt>Fit</dt><dd>{item.fit}</dd></div>}
            {item.color && <div><dt>Colour</dt><dd>{item.color}</dd></div>}
          </dl>
          <fieldset>
            <legend>{WAIST_SIZES ? "Waist size" : "Size"}</legend>
            {sizes.map((option) => (
              <button type="button" key={option} className={size === option ? "is-active" : ""} aria-pressed={size === option} onClick={() => { setSize(option); setAdding((state) => (state === "done" ? "" : state)); }}>{option}</button>
            ))}
          </fieldset>
          <button type="button" className="button button-primary fitr-add" disabled={!size} aria-disabled={Boolean(adding)} onClick={addToBag}>{addLabel}</button>
          <button type="button" className="fitr-details" onClick={() => onOpenProduct(item.product)}>Full details →</button>
        </div>
      )}
    </div>
  );
}
