// "Add to home screen": the browser's own button where there is one, and the
// steps in words where there is not (iPhone).
import React, { useEffect, useState } from "react";
import { Smartphone, X } from "lucide-react";
import { useApp, useStored } from "./ctx";

type Offer = Event & { prompt: () => Promise<void> };
let offer: Offer | null = null;
const listeners = new Set<() => void>();
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  offer = e as Offer;
  listeners.forEach((f) => f());
});

export const installed = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const android = () => /Android/.test(navigator.userAgent);
const apple = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function useOffer() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    listeners.add(f);
    return () => void listeners.delete(f);
  }, []);
  return offer;
}

export function InstallSteps() {
  const { t } = useApp();
  const ready = useOffer();
  if (installed()) return <p>{t("in.done")}</p>;
  return (
    <>
      {ready ? (
        <button type="button" className="button primary" onClick={() => ready.prompt()}>
          <Smartphone size={18} aria-hidden="true" />
          {t("in.button")}
        </button>
      ) : (
        <ul className="steps">
          <li>{t("in.iphone")}</li>
          <li>{t("in.android")}</li>
          <li>{t("in.computer")}</li>
        </ul>
      )}
    </>
  );
}

export function InstallHint() {
  const { t } = useApp();
  const ready = useOffer();
  const [closed, setClosed] = useStored("isolar.app.hint", false);
  if (closed || installed()) return null;
  return (
    <div className="hint-bar">
      <Smartphone aria-hidden="true" />
      <p>
        <strong>{t("in.title")}</strong>
        <span>{t(ready ? "in.short" : apple() ? "in.iphone" : android() ? "in.android" : "in.computer")}</span>
      </p>
      {ready && (
        <button type="button" className="button small" onClick={() => ready.prompt()}>
          {t("in.button")}
        </button>
      )}
      <button type="button" className="close" aria-label={t("x.close")} onClick={() => setClosed(true)}>
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
