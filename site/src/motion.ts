// Smooth scrolling, the reveals, and the wipe between pages. All of it is
// added on top of a page that already reads well without it.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, SplitText);

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let lenis: Lenis | null = null;
export function smoothScroll() {
  if (lenis || calm()) return;
  lenis = new Lenis({ anchors: false });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}
export function scrollToPlace(target: HTMLElement | 0, glide: boolean) {
  if (lenis) lenis.scrollTo(target, { offset: target ? -96 : 0, immediate: !glide, force: true });
  else if (target) target.scrollIntoView();
  else scrollTo(0, 0);
}

/** Reveals what is marked data-reveal as it comes into view. With fresh set,
    the whole page is new to the eye; otherwise leave what is already showing. */
export function reveal(area: Element, fresh: boolean, wait = 0) {
  if (calm()) return () => {};
  const context = gsap.context(() => {
    for (const el of area.querySelectorAll<HTMLElement>("[data-reveal]")) {
      const seen = el.getBoundingClientRect().top < innerHeight;
      if (!fresh && seen) continue;
      // What is on screen waits for the opening screen to leave.
      const delay = seen ? wait : 0;
      const scrollTrigger = { trigger: el, start: "top 88%", once: true };
      let kind = el.dataset.reveal;
      // Chinese has no spaces to break lines on, so it rises as one block.
      if (kind === "lines" && document.documentElement.lang.startsWith("zh")) kind = "rise";
      if (kind === "lines")
        SplitText.create(el, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit: (split) => gsap.from(split.lines, { delay, yPercent: 110, duration: 0.9, stagger: 0.09, ease: "power4.out", scrollTrigger }),
        });
      else if (kind === "media")
        gsap.from(el, { delay, clipPath: "polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)", duration: 1.1, ease: "power3.inOut", clearProps: "clipPath", scrollTrigger });
      else {
        const parts = el.tagName === "UL" ? el.children : el;
        gsap.from(parts, { delay, y: 28, autoAlpha: 0, duration: 0.7, stagger: 0.08, ease: "power3.out", clearProps: "all", scrollTrigger });
      }
    }
  }, area);
  return () => context.revert();
}

/** Covers the page, calls swap, and uncovers it. */
export async function wipe(swap: () => void) {
  const curtain = document.querySelector<HTMLElement>(".curtain")!;
  if (calm()) {
    swap();
    gsap.fromTo("main", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 });
    return;
  }
  const bars = curtain.querySelectorAll("i");
  curtain.classList.add("on");
  await gsap.fromTo(bars, { xPercent: -130 }, { xPercent: 0, duration: 0.36, stagger: 0.05, ease: "power3.in" });
  swap();
  await gsap.to(bars, { xPercent: 130, duration: 0.42, stagger: 0.05, ease: "power3.out" });
  curtain.classList.remove("on");
}
