// What the i-Solar Passport is, and what EMS adds to it.
import React from "react";
import { Check } from "lucide-react";
import { useSite, type Key } from "../i18n";
import { Band, useEnquiry } from "./blocks";

export function Passport() {
  const { t } = useSite();
  const enquiry = useEnquiry();
  const columns: [Key, Key[]][] = [
    ["v.pp.std", ["v.pp.s1", "v.pp.s2", "v.pp.s3", "v.pp.s4"]],
    ["v.pp.ems", ["v.pp.e1", "v.pp.e2", "v.pp.e3", "v.pp.e4"]],
  ];
  return (
    <Band id="passport" title="v.pp.h" text="v.pp.text">
      <div className="pp-two" data-reveal="rise">
        {columns.map(([head, items], i) => (
          <div key={head}>
            <h3>{t(head)}</h3>
            <ul>
              {items.map((item) => (
                <li key={item}>
                  <Check size={18} aria-hidden="true" />
                  {t(item)}
                </li>
              ))}
            </ul>
            {i === 1 && (
              <p>
                <a className="button" href={enquiry("demo")}>
                  {t("pr.ems.quote")}
                </a>
              </p>
            )}
          </div>
        ))}
      </div>
    </Band>
  );
}
