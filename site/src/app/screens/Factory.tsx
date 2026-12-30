// EMS 3D: the whole factory dashboard, inside the app. Sample readings only; it
// is a separate page, loaded when this screen opens.
import React, { useEffect, useRef, useState } from "react";
import { useApp } from "../ctx";

export default function Factory() {
  const { t, dark } = useApp();
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number>();
  useEffect(() => {
    // What the app's own bars leave of the window.
    const room = () => {
      const top = document.querySelector("header.top");
      const tabs = document.querySelector("nav.tabs");
      return [Math.max(0, top?.getBoundingClientRect().bottom ?? 0), tabs?.getBoundingClientRect().height ? tabs.getBoundingClientRect().top : innerHeight];
    };
    // The dashboard is told which part of it is on screen, for its machine panel.
    const tell = () => {
      const box = frame.current?.getBoundingClientRect();
      if (!box) return;
      const [from, to] = room();
      const top = Math.max(0, from - box.top);
      frame.current!.contentWindow?.postMessage({ isolarView: { top, height: Math.max(320, Math.min(box.height, to - box.top) - top) } }, "*");
    };
    // It says how tall it is, so none of it is cut off, and when it turns a page.
    const said = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      if (typeof e.data?.isolarPlant === "number") {
        setHeight(e.data.isolarPlant + 2);
        tell();
      }
      const above = frame.current.getBoundingClientRect().top - room()[0];
      if (e.data?.isolarTop && above < 0) scrollBy({ top: above - 8, behavior: "instant" });
    };
    addEventListener("message", said);
    addEventListener("scroll", tell, { passive: true, capture: true });
    addEventListener("resize", tell);
    return () => {
      removeEventListener("message", said);
      removeEventListener("scroll", tell, { capture: true });
      removeEventListener("resize", tell);
    };
  }, []);
  return (
    <div className="plant">
      <p className="hint">{t("fx.note")}</p>
      {/* The part after # tells the page how to draw itself; a new one needs a new frame. */}
      <iframe ref={frame} key={String(dark)} style={height ? { height } : undefined} title={t("nav.factory")} src={`../factory/index.html#app-${dark ? "dark" : "light"}`} />
    </div>
  );
}
