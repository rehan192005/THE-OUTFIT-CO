import gsap from "gsap";

// The shared "add to bag" effect: a copy of the product photo shrinks and flies
// into the bag icon in the header, then `onLand` runs (add the item there).
// The copy lives outside React, so the item is still added if the visitor
// scrolls, closes a panel or changes page while it flies.
//
//   images   one <img>, or several for a full look
//   button   the button that was pressed; used when the photo is off screen
//   cutout   true for transparent photos: the original leaves its place while
//            the copy flies. Normal photos stay put.
export function flyToBag(images, button, onLand, { cutout = false } = {}) {
  const bag = document.querySelector('.site-header button[aria-label^="Bag"]');
  const list = [images].flat().filter(Boolean);
  if (!list.length || !bag || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    onLand();
    return;
  }
  const to = bag.getBoundingClientRect();
  const flight = gsap.timeline({
    onComplete: () => {
      onLand();
      gsap.fromTo(bag, { scale: 1.3 }, { scale: 1, duration: 0.5, ease: "back.out(3)", clearProps: "transform" });
    },
  });

  list.forEach((image, index) => {
    let from = image.getBoundingClientRect();
    if (from.bottom < 200 || from.top > window.innerHeight - 60) {
      // The photo is scrolled away (phones), so a small copy lifts off the button
      const start = button.getBoundingClientRect();
      const height = 190;
      const width = height * (from.width / from.height || 0.8);
      from = { left: start.left + (start.width - width) / 2, top: start.top - height + 20, width, height };
    }
    const look = window.getComputedStyle(image);
    const copy = image.cloneNode();
    copy.removeAttribute("loading");
    copy.removeAttribute("id");
    copy.alt = "";
    copy.className = "bag-flight";
    copy.style.cssText = `position:fixed;z-index:95;margin:0;max-width:none;max-height:none;pointer-events:none;will-change:transform;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;object-fit:${look.objectFit};object-position:${look.objectPosition};`;
    if (!cutout) copy.style.cssText += "border-radius:14px;background:#fff;box-shadow:0 18px 40px rgba(20,18,15,.22);";
    document.body.appendChild(copy);
    if (cutout) gsap.set(image, { opacity: 0 });

    const x = to.left + to.width / 2 - (from.left + from.width / 2);
    const y = to.top + to.height / 2 - (from.top + from.height / 2);
    const one = gsap.timeline({
      onComplete: () => {
        copy.remove();
        if (cutout) gsap.to(image, { opacity: 1, duration: 0.5, clearProps: "opacity" });
      },
    })
      .to(copy, { x, duration: 0.85, ease: "power1.inOut" }, 0)
      .to(copy, { y, duration: 0.85, ease: "power2.in" }, 0)
      .to(copy, { scale: Math.min(1, 28 / from.height), rotate: 14, duration: 0.85, ease: "power1.out" }, 0)
      .to(copy, { opacity: 0, duration: 0.15 }, 0.72);
    flight.add(one, index * 0.12);
  });
}
