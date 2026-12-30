import { Component, Suspense, lazy, useEffect, useRef, useState } from "react";
import { FIT_ROOM_PANTS } from "./pants";
import { placePair } from "./lineup";
import "./FitRoom.css";

const FitRoom = lazy(() => import("./FitRoom"));

// Plain photos in the same places as the line-up. Shown until the interactive
// version has loaded, and kept if it ever fails to load.
function StillLineUp({ pants }) {
  const phone = window.matchMedia("(max-width: 760px)").matches;
  return (
    <div className="fitr-room">
      <div className="fitr-stage is-still">
        <span className="fitr-floor" aria-hidden="true" />
        {pants.map((item, index) => {
          const place = placePair({ index, count: pants.length, position: 0, width: 100, phone });
          return (
            <img
              key={item.id}
              src={item.photo}
              alt={item.product.name}
              loading="lazy"
              decoding="async"
              style={{ left: `${place.x}%`, transform: `translateX(-50%) scale(${place.scale})`, filter: `blur(${place.blur}px)`, opacity: place.opacity, zIndex: place.zIndex }}
            />
          );
        })}
      </div>
      <div className="fitr-bar" />
    </div>
  );
}

class KeepStill extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function FitRoomSection({ products, ...props }) {
  const sectionRef = useRef(null);
  const [near, setNear] = useState(false);
  const pants = FIT_ROOM_PANTS
    .map((item) => ({ ...item, product: products.find((product) => product.id === item.id) }))
    .filter((item) => item.product);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNear(true); observer.disconnect(); }
    }, { rootMargin: "500px 0px" });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const still = <StillLineUp pants={pants} />;
  return (
    <section className="fitr" id="the-fit-room" ref={sectionRef} aria-labelledby="fitr-title">
      <div className="fitr-head">
        <p className="fitr-kicker">Now fitting</p>
        <h2 id="fitr-title">The Fit Room</h2>
        <p className="fitr-sub">Swipe or drag. Pick a pair to see it up close.</p>
      </div>
      {near ? <KeepStill fallback={still}><Suspense fallback={still}><FitRoom pants={pants} {...props} /></Suspense></KeepStill> : still}
    </section>
  );
}
