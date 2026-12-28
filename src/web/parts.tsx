// Pieces shared by the pages.
import React, { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { moneyRange, type Range } from "../savings";
import { useLang, type T } from "./lang";
import { dashboard, hosted } from "./nav";

export const rm = (r: Range, t: T) =>
  moneyRange(r).replace(" to ", t(" to ", " hingga "));
export const years = ([a, b]: Range, t: T) =>
  (a + b) / 2 > 25 || !a
    ? t("More than 25 years", "Lebih 25 tahun")
    : t(`${a.toFixed(1)} to ${b.toFixed(1)} years`, `${a.toFixed(1)} hingga ${b.toFixed(1)} tahun`);
export const span = ([a, b]: [number, number]) => (a === b ? `${a}` : `${a}–${b}`);

// An item in the quote request. Calculator results carry their own price.
export type Item = { id: string; name: string; price?: Range; count: number };
export type Add = (item: Omit<Item, "count">, by?: number) => void;

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const jump = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth" });

// The dashboard is a separate site with its own link.
export function Dashboard({
  className = "pill-blue",
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const { t } = useLang();
  return (
    <a
      className={className}
      href={dashboard}
      {...(hosted ? { target: "_blank", rel: "noopener" } : {})}
    >
      {children ?? (
        <>
          {t("Open dashboard", "Buka papan pemuka")} <ArrowUpRight />
        </>
      )}
    </a>
  );
}

// Fades its content up the first time it is scrolled into view.
export function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("seen");
          seen.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return (
    <div ref={ref} className={"reveal " + className}>
      {children}
    </div>
  );
}

// A headline set as stepped lines, one under the other.
export function Steps({ lines, as: Tag = "h2" }: { lines: string[]; as?: "h1" | "h2" }) {
  return (
    <Tag className="steplines">
      {lines.map((l, i) => (
        <span key={l} style={{ marginInlineStart: `${i * 0.55}em` }}>
          {l}{" "}
        </span>
      ))}
    </Tag>
  );
}

// A band of songket-style diamonds between sections.
export const Songket = () => <div className="songket" aria-hidden />;

export function Banner({ image, alt, lines }: { image: string; alt: string; lines: string[] }) {
  return (
    <section className="banner framed">
      <img src={image} alt={alt} />
      <Steps as="h1" lines={lines} />
    </section>
  );
}
