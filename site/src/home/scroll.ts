// Scroll-driven sections. Each one is a tall box with a sticky stage inside;
// the scroll position through the box is turned into numbers the CSS uses.
// Without motion (or without scripts) the sections lay out as plain content.
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { calm } from "../motion";

gsap.registerPlugin(ScrollTrigger);

export const moving = () => !calm() && document.documentElement.classList.contains("scrolly");

/** Calls back with 0 to 1 as the box passes from `start` to `end`. */
export function useProgress<T extends HTMLElement>(
  update: (progress: number, box: T) => void,
  start = "top top",
  end = "bottom bottom",
  // The section is pinned only on screens that match this.
  when = "all",
) {
  const ref = useRef<T>(null);
  const latest = useRef(update);
  latest.current = update;
  useLayoutEffect(() => {
    const box = ref.current!;
    if (!moving()) return;
    const screen = matchMedia(when);
    const styled = box.getAttribute("style");
    const run = (self: ScrollTrigger) => latest.current(self.progress, box);
    let trigger: ScrollTrigger | undefined;
    const fit = () => {
      trigger?.kill();
      trigger = undefined;
      // Unpinned, the section goes back to how it looks without motion.
      if (styled === null) box.removeAttribute("style");
      else box.setAttribute("style", styled);
      if (!screen.matches) return;
      trigger = ScrollTrigger.create({ trigger: box, start, end, onUpdate: run, onRefresh: run });
      run(trigger);
    };
    fit();
    screen.addEventListener("change", fit);
    return () => {
      screen.removeEventListener("change", fit);
      trigger?.kill();
    };
  }, [start, end, when]);
  return ref;
}

/** Counts a number up or across to its new value. */
export function useCount(value: number, format: (v: number) => string) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const write = useRef(format);
  write.current = format;
  useLayoutEffect(() => {
    const el = ref.current!;
    if (calm()) {
      shown.current = value;
      el.textContent = write.current(value);
      return;
    }
    const state = { v: shown.current };
    const tween = gsap.to(state, {
      v: value,
      duration: 0.7,
      ease: "power3.out",
      onUpdate: () => {
        shown.current = state.v;
        el.textContent = write.current(state.v);
      },
      scrollTrigger: { trigger: el, start: "top 95%", once: true },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [value, format]);
  return ref;
}
