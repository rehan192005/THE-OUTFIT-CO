import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const hexToRgb = (hex) => {
  const value = hex.replace("#", "");
  const normalized = value.length === 3
    ? value.split("").map((character) => character + character).join("")
    : value;
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
};

const DotGrid = ({
  dotSize = 5,
  gap = 18,
  baseColor = "#3a3446",
  activeColor = "#ffffff",
  proximity = 140,
  shape = "circle",
  fade = 0,
  opacity = 1,
  mouseInteraction = true,
  clickShock = true,
  paused = false,
  mode = "grid",
  dpr,
  className = "",
  style,
}) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    let animationFrame = 0;

    if (mode === "ocean") {
      const host = canvas.parentElement?.parentElement;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const view = { width: 0, height: 0, ratio: 1, small: false };
      const target = { x: 0, z: -2, strength: 0 };
      const smooth = { x: 0, z: -2, strength: 0 };
      let points = [];
      let visible = false;
      let destroyed = false;

      const resize = () => {
        const bounds = canvas.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        view.width = bounds.width;
        view.height = bounds.height;
        view.ratio = Math.min(window.devicePixelRatio || 1, 1.5);
        view.small = window.innerWidth < 700;
        canvas.width = Math.round(bounds.width * view.ratio);
        canvas.height = Math.round(bounds.height * view.ratio);
        context.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);

        const columns = view.small ? 80 : 170;
        const rows = view.small ? 46 : 84;
        points = [];
        for (let column = 0; column < columns; column += 1) {
          for (let row = 0; row < rows; row += 1) {
            points.push({
              x: (column / (columns - 1) - 0.5) * 24,
              z: 3 - (row / (rows - 1)) * 18,
            });
          }
        }
        if (reducedMotion) draw(0);
      };

      const onPointerMove = (event) => {
        if (!host) return;
        const bounds = canvas.getBoundingClientRect();
        const px = (event.clientX - bounds.left) / bounds.width;
        const py = (event.clientY - bounds.top) / bounds.height;
        target.x = (px - 0.5) * 14;
        target.z = 3 - (1 - py) * 14;
        target.strength = 1;
      };
      const onPointerLeave = () => { target.strength = 0; };

      const smoothstep = (edge0, edge1, value) => {
        const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
        return t * t * (3 - 2 * t);
      };

      function draw(now) {
        if (destroyed) return;
        const width = view.width;
        const height = view.height;
        if (!width || !height) return;
        const time = reducedMotion ? 0 : now * 0.001;
        if (!reducedMotion) {
          smooth.x += (target.x - smooth.x) * 0.06;
          smooth.z += (target.z - smooth.z) * 0.06;
          smooth.strength += ((target.strength || 0.35) - smooth.strength) * 0.03;
        }

        context.clearRect(0, 0, width, height);
        context.globalCompositeOperation = "lighter";
        const fovScale = 1 / Math.tan((48 * Math.PI / 180) / 2);
        const halfHeight = height / 2;
        const cameraSin = 0.961524;
        const cameraCos = 0.274721;

        for (const point of points) {
          const wave = Math.sin(point.x * 0.42 + time * 0.8) * 0.32
            + Math.cos(point.z * 0.5 + time * 0.65) * 0.32
            + Math.sin((point.x + point.z) * 0.22 + time * 0.45) * 0.28;
          const distance = Math.hypot(point.x - smooth.x, point.z - smooth.z);
          const ripple = Math.sin(distance * 2.4 - time * 4.2) * 0.55
            * Math.exp(-distance * 0.38) * smooth.strength;
          const y = wave + ripple;
          const relativeY = y - 2.6;
          const relativeZ = point.z - 7.5;
          const depth = -cameraCos * relativeY - cameraSin * relativeZ;
          if (depth <= 0) continue;
          const cameraY = cameraSin * relativeY - cameraCos * relativeZ;
          const x = width / 2 + point.x * fovScale * halfHeight / depth;
          const screenY = height / 2 - cameraY * fovScale * halfHeight / depth;
          const alpha = smoothstep(24, 7, depth) * 0.85;
          if (alpha <= 0.005) continue;

          const ice = smoothstep(-0.2, 0.75, y);
          const ember = smoothstep(0.8, 1.25, y);
          const red = (61 + (191 - 61) * ice) * (1 - ember) + 255 * ember;
          const green = (107 + (209 - 107) * ice) * (1 - ember) + 122 * ember;
          const blue = 255 * (1 - ember) + 61 * ember;
          const size = 16.8 / depth;
          context.fillStyle = `rgba(${Math.round(red)}, ${Math.round(green)}, ${Math.round(blue)}, ${alpha})`;
          context.beginPath();
          context.arc(x, screenY, Math.max(0.35, size / 2), 0, Math.PI * 2);
          context.fill();
        }
        context.globalCompositeOperation = "source-over";

        if (!reducedMotion && visible && !paused) animationFrame = requestAnimationFrame(draw);
      }

      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !reducedMotion && !paused && !animationFrame) {
          animationFrame = requestAnimationFrame(draw);
        } else if (!visible && animationFrame) {
          cancelAnimationFrame(animationFrame);
          animationFrame = 0;
        }
      });
      observer.observe(canvas);
      if (host) {
        host.addEventListener("pointermove", onPointerMove, { passive: true });
        host.addEventListener("pointerleave", onPointerLeave, { passive: true });
      }
      window.addEventListener("resize", resize, { passive: true });
      document.addEventListener("visibilitychange", onPointerLeave);
      resize();
      canvas.parentElement?.classList.add("is-ready");

      return () => {
        destroyed = true;
        observer.disconnect();
        cancelAnimationFrame(animationFrame);
        if (host) {
          host.removeEventListener("pointermove", onPointerMove);
          host.removeEventListener("pointerleave", onPointerLeave);
        }
        window.removeEventListener("resize", resize);
        document.removeEventListener("visibilitychange", onPointerLeave);
        canvas.parentElement?.classList.remove("is-ready");
      };
    }

    let points = [];
    let pointer = { x: -1000, y: -1000, active: false };
    let shocks = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(dpr ?? window.devicePixelRatio ?? 1, 2);
      canvas.width = Math.round(rect.width * ratio);
      canvas.height = Math.round(rect.height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const spacing = dotSize + gap;
      points = [];
      for (let y = spacing / 2; y < rect.height; y += spacing) {
        for (let x = spacing / 2; x < rect.width; x += spacing) {
          points.push({ x, y, offsetX: 0, offsetY: 0, vx: 0, vy: 0 });
        }
      }
    };

    const onPointerMove = (event) => {
      if (!mouseInteraction) return;
      const rect = canvas.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top, active: true };
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onPointerDown = (event) => {
      if (!clickShock) return;
      const rect = canvas.getBoundingClientRect();
      shocks.push({ x: event.clientX - rect.left, y: event.clientY - rect.top, start: performance.now() });
    };

    const draw = (now) => {
      const rect = canvas.getBoundingClientRect();
      context.clearRect(0, 0, rect.width, rect.height);
      context.globalAlpha = opacity;
      const base = hexToRgb(baseColor);
      const active = hexToRgb(activeColor);

      shocks = shocks.filter((shock) => now - shock.start < 900);
      const horizon = rect.height * 0.34;
      for (const point of points) {
        const sourceY = point.y / rect.height;
        if (sourceY < 0.18) continue;
        const normalizedX = (point.x - rect.width / 2) / (rect.width / 2);
        const depth = Math.max(0, Math.min(1, (sourceY - 0.18) / 0.82));
        let projectedX = rect.width / 2 + normalizedX * rect.width * (0.55 + depth * 0.45);
        let projectedY = horizon + Math.pow(depth, 1.48) * (rect.height - horizon);
        const flow = now * 0.0019;
        const flowingX = normalizedX;
        const primarySurface =
          Math.sin(flowingX * 2.1 + depth * 3.4 + flow) * (8 + depth * 16);
        const secondarySurface =
          Math.sin(flowingX * 5.2 - depth * 2.1 - flow * 0.58) * (3 + depth * 7);
        const surfaceDrift =
          Math.sin((flowingX * 3.8 + depth * 5.6) - flow * 0.42) * (2.5 + depth * 4.5);
        const waterCurrent =
          Math.sin(projectedX * 0.018 + projectedY * 0.012 - flow * 2.15) * (2 + depth * 5);
        projectedY += primarySurface + secondarySurface + surfaceDrift;
        projectedX += waterCurrent;
        projectedY += Math.cos(projectedX * 0.009 - now * 0.0009) * (1.5 + depth * 4);

        let forceX = 0;
        let forceY = 0;
        let energy = 0;

        if (pointer.active) {
          const dx = projectedX - pointer.x;
          const dy = projectedY - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance < proximity && distance > 0) {
            const influence = 1 - distance / proximity;
            const ripple = Math.sin(distance * 0.095 - now * 0.012);
            forceX += ripple * influence * 7;
            forceY += ripple * influence * 24;
            energy = Math.max(energy, influence);
          }
        }

        for (const shock of shocks) {
          const age = (now - shock.start) / 900;
          const dx = projectedX - shock.x;
          const dy = projectedY - shock.y;
          const distance = Math.hypot(dx, dy);
          const front = age * 320;
          if (Math.abs(distance - front) < 55 && distance > 0) {
            const influence = 1 - Math.abs(distance - front) / 55;
            forceX += (dx / distance) * influence * 30;
            forceY += (dy / distance) * influence * 30;
            energy = Math.max(energy, influence);
          }
        }

        point.vx += (forceX - point.offsetX * 0.22 - point.vx * 0.72);
        point.vy += (forceY - point.offsetY * 0.22 - point.vy * 0.72);
        point.offsetX += point.vx;
        point.offsetY += point.vy;

        const fadeEdge = fade > 0
          ? Math.min(projectedX, rect.width - projectedX, projectedY, rect.height - projectedY) / (fade * 160)
          : 1;
        const edgeOpacity = Math.max(0, Math.min(1, fadeEdge));
        const leftGlow = Math.max(0, 1 - projectedX / (rect.width * 0.55));
        const color = active.map((channel, index) => {
          const mixed = base[index] + (channel - base[index]) * (0.45 + energy);
          return Math.round(index === 0 ? mixed * (1 - leftGlow * 0.45) : index === 1 ? mixed * (1 - leftGlow * 0.15) : mixed);
        });
        context.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${edgeOpacity * (0.55 + depth * 0.45)})`;
        context.beginPath();
        const size = dotSize * (0.32 + depth * 0.7) * (1 + energy * 0.35);
        if (shape === "square") {
          context.rect(projectedX + point.offsetX - size / 2, projectedY + point.offsetY - size / 2, size, size);
        } else {
          context.arc(projectedX + point.offsetX, projectedY + point.offsetY, size / 2, 0, Math.PI * 2);
        }
        context.fill();
      }
      context.globalAlpha = 1;
      if (!paused) animationFrame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("pointerdown", onPointerDown);
    animationFrame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointerdown", onPointerDown);
    };
  }, [dotSize, gap, baseColor, activeColor, proximity, shape, fade, opacity, mouseInteraction, clickShock, paused, mode, dpr]);

  return (
    <div className={`dot-grid ${className}`.trim()} style={style}>
      <canvas ref={canvasRef} className="dot-grid__canvas" />
    </div>
  );
};

// A real heading. The first time it scrolls into view, dots gather into the
// letters and then turn into the solid text, so it is always easy to read.
const GATHER = 1100;

export function ParticleHeading({ text, highlight = "" }) {
  const headingRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const heading = headingRef.current;
    const canvas = canvasRef.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const context = canvas.getContext("2d");
    let frame = 0;

    const play = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);

      // Draw the words where the real text stands, then read where the ink is
      const look = window.getComputedStyle(heading);
      const from = canvas.getBoundingClientRect();
      const dots = [];
      heading.querySelectorAll("span").forEach((part) => {
        const box = part.getBoundingClientRect();
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);
        context.font = `${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
        if ("letterSpacing" in context) context.letterSpacing = look.letterSpacing === "normal" ? "0px" : look.letterSpacing;
        context.textBaseline = "middle";
        context.fillStyle = "#000";
        context.fillText(part.textContent, box.left - from.left, box.top - from.top + box.height / 2);
        const ink = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const color = window.getComputedStyle(part).color;
        for (let y = 1; y < height; y += 3) {
          for (let x = 1; x < width; x += 3) {
            if (ink[(Math.floor(y * ratio) * canvas.width + Math.floor(x * ratio)) * 4 + 3] < 120) continue;
            const angle = Math.random() * Math.PI * 2;
            const far = 60 + Math.random() * 160;
            dots.push({ x, y, fromX: Math.cos(angle) * far, fromY: Math.sin(angle) * far, color });
          }
        }
      });

      const start = performance.now();
      heading.classList.add("is-gathering");
      const draw = (now) => {
        const progress = Math.min(1, (now - start) / GATHER);
        const left = (1 - progress) ** 4;
        context.clearRect(0, 0, width, height);
        for (const dot of dots) {
          context.fillStyle = dot.color;
          context.beginPath();
          context.arc(dot.x + dot.fromX * left, dot.y + dot.fromY * left, 1.35, 0, Math.PI * 2);
          context.fill();
        }
        if (progress < 1) frame = requestAnimationFrame(draw);
        else heading.classList.remove("is-gathering"); // the solid text fades in over the dots
      };
      frame = requestAnimationFrame(draw);
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      play();
    }, { threshold: 0.35 });
    observer.observe(heading);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      heading.classList.remove("is-gathering");
    };
  }, [text, highlight]);

  const parts = highlight ? text.split(new RegExp(`(${highlight})`)).filter(Boolean) : [text];
  return (
    <h2 ref={headingRef} className="particle-heading">
      {parts.map((part) => <span key={part} className={part === highlight ? "is-highlight" : undefined}>{part}</span>)}
      <canvas ref={canvasRef} aria-hidden="true" />
    </h2>
  );
}

gsap.registerPlugin(ScrollTrigger);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function AnimatedFooter() {
  const footerRef = useRef(null);
  const wordmarkRef = useRef(null);
  const canvasRef = useRef(null);

  useLayoutEffect(() => {
    const footer = footerRef.current;
    const wordmark = wordmarkRef.current;
    const canvas = canvasRef.current;
    if (!footer || !wordmark || !canvas) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return undefined;

    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return undefined;

    const motion = { reveal: 0 };
    const pointer = { x: -10000, y: -10000 };
    let points = [];
    let frame = 0;
    let visible = false;
    let startTime = 0;

    const makePoints = () => {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(bounds.width * scale);
      canvas.height = Math.round(bounds.height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);

      const mask = document.createElement("canvas");
      const maskScale = 0.5;
      mask.width = Math.max(1, Math.round(bounds.width * maskScale));
      mask.height = Math.max(1, Math.round(bounds.height * maskScale));
      const maskContext = mask.getContext("2d", { willReadFrequently: true });
      if (!maskContext) return;

      const fontSize = window.innerWidth * 0.125;
      const mainText = "THE OUTFIT CO.";
      const fontFamily = 'Arial, Helvetica, sans-serif';
      maskContext.fillStyle = "#fff";
      maskContext.textBaseline = "alphabetic";

      const drawLine = (text, size, tracking, baseline) => {
        maskContext.font = `700 ${size * maskScale}px ${fontFamily}`;
        const glyphs = [...text].map((character) => maskContext.measureText(character).width);
        const textWidth = glyphs.reduce((total, width) => total + width, 0) + tracking * maskScale * (text.length - 1);
        let cursor = (mask.width - textWidth) / 2;
        const accentRanges = [];
        [...text].forEach((character, index) => {
          const accentStart = character === "O" ? cursor : 0;
          maskContext.fillText(character, cursor, baseline * maskScale);
          if (character === "O") accentRanges.push([accentStart, cursor + glyphs[index]]);
          cursor += glyphs[index] + tracking * maskScale;
        });
        return {
          accentRanges,
          accentTop: baseline * maskScale - size * maskScale * 0.82,
          accentBottom: baseline * maskScale + size * maskScale * 0.16,
        };
      };

      const accent = drawLine(mainText, fontSize, fontSize * -0.02, bounds.height * 0.6);

      const pixels = maskContext.getImageData(0, 0, mask.width, mask.height).data;
      const stride = window.innerWidth < 700 ? 3 : 2;
      const next = [];
      for (let y = 0; y < mask.height; y += stride) {
        for (let x = 0; x < mask.width; x += stride) {
          if (pixels[(y * mask.width + x) * 4 + 3] < 150) continue;
          next.push({
            x: x / maskScale - bounds.width / 2,
            y: y / maskScale - bounds.height / 2,
            seed: Math.random(),
            accent: accent.accentRanges.some(([left, right]) => x >= left && x <= right)
              && y >= accent.accentTop && y <= accent.accentBottom,
          });
        }
      }
      points = next;
    };

    const draw = (time) => {
      frame = 0;
      if (!visible) return;
      if (!startTime) startTime = time;
      const elapsed = (time - startTime) * 0.001;
      const bounds = canvas.getBoundingClientRect();
      context.clearRect(0, 0, bounds.width, bounds.height);

      for (const point of points) {
        const spread = 1 - motion.reveal;
        const driftX = Math.sin(point.seed * 91.7) * bounds.width * 0.64 * spread;
        const driftY = (Math.cos(point.seed * 47.3) * 0.7 + 0.85) * bounds.height * 1.4 * spread;
        let x = bounds.width / 2 + point.x + driftX;
        let y = bounds.height / 2 + point.y + driftY;
        y += Math.sin(point.x * 0.012 + elapsed * 1.2) * 3 * motion.reveal;

        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 110) {
          const push = (110 - distance) * 0.55;
          x += (dx / (distance || 1)) * push;
          y += (dy / (distance || 1)) * push;
        }

        const vertical = 1 - clamp(y / bounds.height, 0, 1);
        const alpha = point.accent ? 0.95 : 0.25 + vertical * 0.5;
        const red = point.accent ? 255 : Math.round(61 + vertical * 130);
        const green = point.accent ? 20 : Math.round(107 + vertical * 102);
        const blue = point.accent ? 31 : 255;
        context.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha})`;
        const radius = 1.2 + point.seed * 1.2;
        context.fillRect(x - radius / 2, y - radius / 2, radius, radius);
      }

      frame = requestAnimationFrame(draw);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(draw);
    }, { rootMargin: "120px" });
    observer.observe(footer);

    makePoints();
    if (points.length) footer.classList.add("has-particles");
    const onResize = () => makePoints();
    const onPointerMove = (event) => {
      const bounds = canvas.getBoundingClientRect();
      pointer.x = event.clientX - bounds.left;
      pointer.y = event.clientY - bounds.top;
    };
    const onPointerLeave = () => {
      pointer.x = -10000;
      pointer.y = -10000;
    };
    footer.addEventListener("pointermove", onPointerMove, { passive: true });
    footer.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    const lift = gsap.fromTo(wordmark, { yPercent: 50 }, {
      yPercent: 0,
      ease: "none",
      scrollTrigger: {
        trigger: footer,
        start: "top bottom",
        end: "bottom bottom",
        scrub: 1,
      },
    });
    const assembly = gsap.to(motion, {
      reveal: 1,
      ease: "none",
      scrollTrigger: {
        trigger: footer,
        start: "top 90%",
        end: "bottom bottom",
        scrub: 0.8,
      },
    });

    return () => {
      observer.disconnect();
      footer.removeEventListener("pointermove", onPointerMove);
      footer.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      if (frame) cancelAnimationFrame(frame);
      footer.classList.remove("has-particles");
      lift.scrollTrigger?.kill();
      assembly.scrollTrigger?.kill();
      lift.kill();
      assembly.kill();
    };
  }, []);

  return (
    <div className="animated-footer" aria-hidden="true" ref={footerRef}>
      <div className="animated-footer-intro">
        <span className="animated-footer-name">The Outfit Co</span>
        <span className="animated-footer-note">Everyday style, thoughtfully chosen.</span>
      </div>
      <div className="animated-footer-stage">
        <canvas className="animated-footer-particles" ref={canvasRef} aria-hidden="true" />
        <div className="animated-footer-wordmark" ref={wordmarkRef} aria-hidden="true">
          <span className="animated-footer-main-word">THE <span className="animated-footer-accent">O</span>UTFIT C<span className="animated-footer-accent">O</span>.</span>
        </div>
      </div>
      <span className="animated-footer-caption">The Outfit Co</span>
    </div>
  );
}

const scrambleGlyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+<>/";

export function AboutHoverEffects() {
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (reducedMotion || !finePointer) return undefined;

    const page = document.querySelector(".about-page");
    if (!page) return undefined;
    const cleanups = [];

    page.querySelectorAll(".about-value").forEach((card) => {
      gsap.set(card, { transformPerspective: 900 });
      const rotateX = gsap.quickTo(card, "rotationX", { duration: 0.7 });
      const rotateY = gsap.quickTo(card, "rotationY", { duration: 0.7 });

      const onMove = (event) => {
        const bounds = card.getBoundingClientRect();
        rotateY(((event.clientX - bounds.left) / bounds.width - 0.5) * 6);
        rotateX((0.5 - (event.clientY - bounds.top) / bounds.height) * 6);
        card.style.setProperty("--mx", `${event.clientX - bounds.left}px`);
        card.style.setProperty("--my", `${event.clientY - bounds.top}px`);
      };
      const onLeave = () => {
        rotateX(0);
        rotateY(0);
      };

      card.addEventListener("pointermove", onMove, { passive: true });
      card.addEventListener("pointerleave", onLeave, { passive: true });
      cleanups.push(() => {
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerleave", onLeave);
        gsap.killTweensOf(card);
        card.style.removeProperty("--mx");
        card.style.removeProperty("--my");
      });
    });

    page.querySelectorAll(".main-nav a, .main-nav .nav-trigger").forEach((item) => {
      const label = item.textContent;
      const priorAriaLabel = item.getAttribute("aria-label");
      let frameId = 0;
      item.setAttribute("aria-label", priorAriaLabel || label);

      const onEnter = () => {
        let frame = 0;
        cancelAnimationFrame(frameId);
        const animate = () => {
          item.textContent = [...label].map((character, index) => {
            if (character === " " || index < frame / 2) return character;
            return scrambleGlyphs[Math.floor(Math.random() * scrambleGlyphs.length)];
          }).join("");
          frame += 1;
          if (frame <= label.length * 2) frameId = requestAnimationFrame(animate);
          else item.textContent = label;
        };
        frameId = requestAnimationFrame(animate);
      };
      const onLeave = () => {
        cancelAnimationFrame(frameId);
        item.textContent = label;
      };

      item.addEventListener("pointerenter", onEnter, { passive: true });
      item.addEventListener("pointerleave", onLeave, { passive: true });
      cleanups.push(() => {
        cancelAnimationFrame(frameId);
        item.removeEventListener("pointerenter", onEnter);
        item.removeEventListener("pointerleave", onLeave);
        item.textContent = label;
        if (priorAriaLabel === null) item.removeAttribute("aria-label");
        else item.setAttribute("aria-label", priorAriaLabel);
      });
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  return null;
}

export function About() {
  return (
    <>
      <main className="about-page" id="top" tabIndex={-1}>
        <section className="about-hero about-hero-grid">
          <DotGrid
            mode="ocean"
            className="dot-grid--ocean"
            style={{ position: "absolute", inset: 0 }}
          />
          <div className="about-hero-copy">
            <p className="about-kicker">About The Outfit Co</p>
            <h1>Everyday style, thoughtfully chosen.</h1>
            <p>We bring together dependable clothing, footwear and accessories for people who want style to feel simple, comfortable and accessible.</p>
          </div>
        </section>
        <section className="about-content">
          <div>
            <ParticleHeading text="Our story" highlight="Our" />
            <p>The Outfit Co was created to make it easier to find well-made essentials and standout pieces in one place. Our collection combines trusted brands with styles for work, weekends and every occasion in between.</p>
          </div>
          <div>
            <ParticleHeading text="What we value" highlight="value" />
            <p>We believe in honest value, considered choices and a straightforward shopping experience. From clear sizing to easy returns, every detail is designed to help you shop with confidence.</p>
          </div>
        </section>
        <section className="about-values">
          <div className="about-value">
            <svg className="about-value-icon" viewBox="0 0 48 48" aria-hidden="true">
              <path d="M24 8v5M24 13c-2 6-8 7-13 9M24 13c2 6 8 7 13 9M11 22c4 2 8 1 13-9 5 10 9 11 13 9M11 22l13 7 13-7"/>
            </svg>
            <strong>Curated selection</strong><span>Styles chosen for everyday wear</span>
          </div>
          <div className="about-value">
            <svg className="about-value-icon" viewBox="0 0 48 48" aria-hidden="true">
              <path d="M5 15h24v19H5zM29 21h7l7 8v5H29zM11 38a4 4 0 1 0 8 0 4 4 0 0 0-8 0ZM33 38a4 4 0 1 0 8 0 4 4 0 0 0-8 0Z"/>
            </svg>
            <strong>Easy shopping</strong><span>Simple delivery and 7-day returns</span>
          </div>
          <div className="about-value">
            <svg className="about-value-icon" viewBox="0 0 48 48" aria-hidden="true">
              <path d="M24 5l15 6v10c0 10-6 18-15 22C15 39 9 31 9 21V11zM17 24l5 5 10-11"/>
            </svg>
            <strong>Trusted brands</strong><span>Recognized names in one place</span>
          </div>
        </section>
      </main>
      <AboutHoverEffects />
      <AnimatedFooter />
    </>
  );
}
