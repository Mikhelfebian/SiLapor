import Lenis from "lenis";
import { gsap, ScrollTrigger } from "./gsap";

let instance = null;

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function initSmoothScroll() {
  if (instance || prefersReducedMotion()) return () => {};

  const lenis = new Lenis({
    duration: 1.15,
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.5,
  });

  instance = lenis;

  const onScroll = () => ScrollTrigger.update();
  lenis.on("scroll", onScroll);

  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return () => {
    gsap.ticker.remove(raf);
    lenis.off("scroll", onScroll);
    lenis.destroy();
    if (instance === lenis) instance = null;
  };
}

export function scrollTo(target, options = {}) {
  const resolved =
    typeof target === "string" ? document.querySelector(target) : target;
  if (resolved === null || resolved === undefined) return;

  if (instance) {
    instance.scrollTo(resolved, {
      offset: typeof resolved === "number" ? 0 : -64,
      duration: 1.15,
      ...options,
    });
    return;
  }

  const behavior = prefersReducedMotion() ? "auto" : "smooth";
  if (typeof resolved === "number") {
    window.scrollTo({ top: resolved, behavior });
  } else {
    resolved.scrollIntoView({ behavior, block: "start" });
  }
}
