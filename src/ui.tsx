import React, { useId, useState } from "react";
import {
  Wind,
  Fan,
  Lightbulb,
  Droplets,
  Factory,
  Sun,
  Cog,
  Rows3,
  Bot,
  BatteryCharging,
  Disc3,
  Grip,
  Spline,
  Stamp,
  Scissors,
  Package,
} from "lucide-react";
import { f } from "./data";

// One icon per asset slot, in slot order.
export const devices = [
  Wind,
  Fan,
  Lightbulb,
  Fan,
  Droplets,
  Factory,
  Wind,
  Sun,
  Cog,
  Rows3,
  Bot,
  BatteryCharging,
  Disc3,
  Grip,
  Spline,
  Stamp,
  Scissors,
  Package,
];
export function Status({ s }: { s: string }) {
  return (
    <span className={"status s-" + s}>
      <i />
      {s}
    </span>
  );
}
export function Line({
  values,
  labels = [],
  color = "var(--accent)",
  unit = "kW",
}: {
  values: number[];
  labels?: string[];
  color?: string;
  unit?: string;
}) {
  const id = useId(),
    [k, K] = useState(-1),
    mini = !labels.length;
  const max = Math.max(...values, 1),
    lo = Math.min(...values),
    base = Math.max(0, lo - (max - lo) * 0.26 - 1),
    top = max + (max - base) * 0.13;
  const path = values
    .map((v, i) =>
      [
        (i * 300) / Math.max(1, values.length - 1),
        100 - ((v - base) * 100) / (top - base),
      ].join(","),
    )
    .join(" ");
  const idx = Math.min(k, values.length - 1);
  const graph = (
    <svg viewBox="0 0 300 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop style={{ stopColor: color }} stopOpacity=".22" />
          <stop offset="1" style={{ stopColor: color }} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={"0,100 " + path + " 300,100"}
        fill={"url(#" + id + ")"}
      />
      <polyline
        points={path}
        fill="none"
        style={{ stroke: color }}
        strokeWidth={mini ? 1.5 : 2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
  if (mini) return graph;
  return (
    <div
      className="graph"
      tabIndex={0}
      aria-label={"Trend in " + unit + ", arrow keys to inspect"}
      onKeyDown={(e) =>
        K(
          Math.max(
            0,
            Math.min(
              values.length - 1,
              idx + (e.key === "ArrowRight" ? 1 : -1),
            ),
          ),
        )
      }
      onBlur={() => K(-1)}
      onPointerLeave={() => K(-1)}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        K(Math.round(((e.clientX - r.left) / r.width) * (values.length - 1)));
      }}
    >
      {[0, 0.5, 1].map((p) => (
        <small key={p} style={{ top: p * 100 + "%" }}>
          {f(top - (top - base) * p, 0)}
        </small>
      ))}
      {graph}
      {[0, 0.5, 1].map((p) => (
        <time
          key={p}
          style={{
            left: p * 100 + "%",
            transform: "translateX(-" + 100 * p + "%)",
          }}
        >
          {labels[Math.round(p * (labels.length - 1))]}
        </time>
      ))}
      {idx >= 0 && (
          <span
            className="cursor"
            style={{
              left: (idx / Math.max(1, values.length - 1)) * 100 + "%",
            }}
          >
            <span
              style={{
                top: 100 - ((values[idx] - base) * 100) / (top - base) + "%",
                background: color,
              }}
            />
          </span>
      )}
      {idx >= 0 && (
        <strong
          style={{
            left:
              Math.min(68, (idx / Math.max(1, values.length - 1)) * 100) + "%",
          }}
        >
          {labels[idx]} · {f(values[idx])} {unit}
        </strong>
      )}
    </div>
  );
}
// Columns with a readout: hover, or focus and use the arrow keys.
export function Bars({
  values,
  labels,
  unit,
  mark = -1,
  digits = 0,
}: {
  values: number[];
  labels: string[];
  unit: string;
  mark?: number;
  digits?: number;
}) {
  const [k, K] = useState(-1),
    max = Math.max(...values, 1),
    at = Math.min(k, values.length - 1);
  return (
    <div
      className="bars"
      tabIndex={0}
      aria-label={"Columns in " + unit + ", arrow keys to inspect"}
      onPointerLeave={() => K(-1)}
      onBlur={() => K(-1)}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        K(
          Math.max(
            0,
            Math.min(
              values.length - 1,
              at + (e.key === "ArrowRight" ? 1 : -1),
            ),
          ),
        );
      }}
    >
      {values.map((v, i) => (
        <span
          key={i}
          className={i === mark ? "mark" : i === at ? "at" : ""}
          onPointerEnter={() => K(i)}
        >
          <b style={{ height: Math.max(3, (100 * v) / max) + "%" }} />
        </span>
      ))}
      {at >= 0 && (
        <strong>
          {labels[at]}: {f(values[at], digits)} {unit}
        </strong>
      )}
    </div>
  );
}

// A segmented dial. The outer ring is `value`, the inner ring is `limit`.
export function Gauge({
  value,
  limit,
  unit,
}: {
  value: number;
  limit: number;
  unit: string;
}) {
  const max = Math.max(value, limit, 1) * 1.08,
    n = 36;
  const ring = (v: number, r: number, cls: string) =>
    Array.from({ length: n }, (_, k) => (
      <line
        key={cls + k}
        className={(k + 0.5) / n <= v / max ? cls : "off"}
        x1="100"
        y1={100 - r}
        x2="100"
        y2={100 - r - 11}
        transform={`rotate(${-135 + (270 * k) / (n - 1)} 100 100)`}
      />
    ));
  return (
    <svg
      className="gauge"
      viewBox="0 0 200 180"
      role="img"
      aria-label={`${f(value)} ${unit}, against ${f(limit)} ${unit}`}
    >
      {ring(value, 80, value > limit ? "over" : "now")}
      {ring(limit, 63, "limit")}
      <text x="100" y="104" className="big">
        {f(value, 0)}
      </text>
      <text x="100" y="124">
        {unit}
      </text>
    </svg>
  );
}
