// The 3D factory: the earlier dashboard's plant view, shown inside the app.
// Sample readings only; it is a separate page, loaded when this screen opens.
import React, { useEffect, useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import { useApp } from "../ctx";

export default function Factory({ staff = false }: { staff?: boolean }) {
  const { t, dark } = useApp();
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number>();
  // The plant view says how tall it is, so none of it is cut off.
  useEffect(() => {
    const said = (e: MessageEvent) => e.source === frame.current?.contentWindow && typeof e.data?.isolarPlant === "number" && setHeight(e.data.isolarPlant + 2);
    addEventListener("message", said);
    return () => removeEventListener("message", said);
  }, []);
  return (
    <div className="plant">
      <p className="hint">{t("fx.note")}</p>
      <a className="button small" href={`../factory/index.html#from-${staff ? "staff" : "app"}`}>
        <Maximize2 size={16} aria-hidden="true" />
        {t("fx.full")}
      </a>
      {/* The part after # tells the page how to draw itself; a new one needs a new frame. */}
      <iframe ref={frame} key={String(dark)} style={height ? { height } : undefined} title={t("nav.factory")} src={`../factory/index.html#embed-${dark ? "dark" : "light"}`} />
    </div>
  );
}
