// The i-Solar ecosystem told by scrolling: each step appears on a path that
// draws itself to the next one. With reduced motion, or no script, all eight
// are simply there.
import React, { useLayoutEffect, useRef } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FileText, Gauge, LifeBuoy, Recycle, ScanSearch, Smartphone, Wrench } from "lucide-react";
import { useSite, type Key } from "../i18n";
import { moving } from "../home/scroll";
import { RedPacket } from "../RedPacket";

const icons = [ScanSearch, FileText, Wrench, Smartphone, Gauge, null, LifeBuoy, Recycle];

export default function Journey() {
  const { t } = useSite();
  const list = useRef<HTMLOListElement>(null);
  useLayoutEffect(() => {
    if (!moving()) return;
    const ol = list.current!;
    ol.classList.add("armed");
    const triggers = [...ol.children].map((step) => ScrollTrigger.create({ trigger: step, start: "top 80%", once: true, onEnter: () => step.classList.add("on") }));
    return () => {
      triggers.forEach((trigger) => trigger.kill());
      ol.classList.remove("armed");
    };
  }, []);
  return (
    <ol className="journey" ref={list}>
      {icons.map((Icon, i) => (
        <li key={i}>
          <i className="node" aria-hidden="true">
            {Icon ? <Icon size={26} /> : <RedPacket size={22} />}
          </i>
          {i < icons.length - 1 && (
            <>
              <span className="link" aria-hidden="true" />
              {/* The curve swings across to where the next step's mark sits. */}
              <svg className="curve" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path d={i % 2 ? "M100 0C100 55 0 45 0 100" : "M0 0C0 55 100 45 100 100"} />
              </svg>
            </>
          )}
          <div>
            <h3>{t(`v.eco${i + 1}` as Key)}</h3>
            <p>{t(`v.eco${i + 1}b` as Key)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
