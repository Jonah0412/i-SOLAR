// The five-day forecast: how much the panels are expected to make.
import React from "react";
import { Cloud, CloudRain, Sun } from "lucide-react";
import { useAccount, useApp, type Key } from "./ctx";
import { Card } from "./ui";

const skies = { sun: Sun, cloud: Cloud, rain: CloudRain };

export function Weather({ className }: { className: string }) {
  const { forecast } = useAccount();
  const { t, num, day } = useApp();
  return (
    <Card title={t("ov.weather")} className={className} extra={<span className="chip">{t("x.sample")}</span>}>
      <ul className="weather">
        {forecast.map((f) => {
          const Icon = skies[f.sky];
          return (
            <li key={f.date}>
              <span>{day(f.date, { weekday: "short", day: "numeric" })}</span>
              <Icon size={22} aria-hidden="true" />
              <span className="sky-name">{t(`ov.sky.${f.sky}` as Key)}</span>
              <strong>{num(f.kwh)} kWh</strong>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
