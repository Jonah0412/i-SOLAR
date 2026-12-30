// A small isometric building, drawn to match what the visitor picked. It is a
// picture only: the readings beside it are written as text.
import React from "react";
import type { Building } from "../quick";

type P = [number, number, number];
const C = Math.cos(Math.PI / 6);
const flat = ([x, y, z]: P): [number, number] => [(x - y) * C, (x + y) / 2 - z];

export default function Model({ type, count, battery, label }: { type: Building; count: number; battery: boolean; label: string }) {
  const seen: [number, number][] = [];
  const shapes: React.ReactNode[] = [];
  const face = (points: P[], fill: string, extra?: React.SVGProps<SVGPolygonElement>) => {
    const at = points.map(flat);
    seen.push(...at);
    shapes.push(<polygon key={shapes.length} points={at.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ")} fill={fill} stroke="#161605" strokeWidth="0.05" strokeLinejoin="round" {...extra} />);
  };
  /** A box: the two walls facing us, then the top. */
  const box = (x: number, y: number, z: number, w: number, d: number, h: number, top: string, left: string, right: string) => {
    face([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], left);
    face([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], right);
    face([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], top);
  };
  /** Rows of panels lying on a flat roof. */
  const panels = (x: number, y: number, z: number, w: number, d: number) => {
    const rows = Math.max(1, Math.floor(d / 1.1));
    const cols = Math.max(1, Math.floor(w / 0.9));
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const px = x + 0.1 + c * ((w - 0.2) / cols),
          py = y + 0.15 + r * ((d - 0.3) / rows),
          pw = (w - 0.2) / cols - 0.1,
          pd = (d - 0.3) / rows - 0.22;
        face([[px, py, z + 0.3], [px + pw, py, z + 0.3], [px + pw, py + pd, z + 0.08], [px, py + pd, z + 0.08]], "#24496b", { stroke: "#aad1ee", strokeWidth: 0.04 });
      }
  };
  /** Windows along the two walls facing us, one row a floor. */
  const windows = (w: number, d: number, floor: number, z: number) => {
    for (let x = 0.4; x + 0.6 <= w - 0.2; x += 1) face([[x, d, z + floor * 0.3], [x + 0.6, d, z + floor * 0.3], [x + 0.6, d, z + floor * 0.75], [x, d, z + floor * 0.75]], "#aad1ee");
    for (let y = 0.4; y + 0.6 <= d - 0.2; y += 1) face([[w, y, z + floor * 0.3], [w, y + 0.6, z + floor * 0.3], [w, y + 0.6, z + floor * 0.75], [w, y, z + floor * 0.75]], "#7fb0d6");
  };
  const ground = (w: number, d: number) => face([[-1, -1, 0], [w + 1, -1, 0], [w + 1, d + 1.4, 0], [-1, d + 1.4, 0]], "#e4e2d0", { stroke: "none" });

  if (type === "home") {
    const w = 5,
      d = 3.6,
      floor = 1.15,
      h = count * floor;
    ground(w + 1.6, d);
    for (let i = 0; i < count; i++) {
      box(0, 0, i * floor, w, d, floor, "#f5f4ed", "#f0ead6", "#d9d2b8");
      windows(w, d, floor, i * floor);
    }
    // The pitched roof, its front slope covered in panels.
    face([[0, 0, h], [w, 0, h], [w, d / 2, h + 1.4], [0, d / 2, h + 1.4]], "#8f4a32");
    face([[0, d / 2, h + 1.4], [w, d / 2, h + 1.4], [w, d, h], [0, d, h]], "#b25f3f");
    face([[w, 0, h], [w, d, h], [w, d / 2, h + 1.4]], "#d9d2b8");
    const on = (u: number, v: number): P => [u, d / 2 + (v * d) / 2, h + 1.4 * (1 - v) + 0.05];
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 2; r++) face([on(0.35 + c * 1.1, 0.12 + r * 0.4), on(1.3 + c * 1.1, 0.12 + r * 0.4), on(1.3 + c * 1.1, 0.46 + r * 0.4), on(0.35 + c * 1.1, 0.46 + r * 0.4)], "#24496b", { stroke: "#aad1ee", strokeWidth: 0.04 });
    if (battery) box(w + 0.5, d - 1, 0, 0.7, 0.8, 1.2, "#c8ea9a", "#9fd17f", "#7fb560");
  } else if (type === "company") {
    const w = 6,
      d = 4,
      floor = 0.85,
      h = count * floor;
    ground(w + 1.8, d);
    for (let i = 0; i < count; i++) {
      box(0, 0, i * floor, w, d, floor, "#d9d7c4", "#f5f4ed", "#dcd9c4");
      windows(w, d, floor, i * floor);
    }
    panels(0, 0, h, w, d);
    if (battery) box(w + 0.6, d - 1.4, 0, 0.9, 1.2, 1.3, "#c8ea9a", "#9fd17f", "#7fb560");
  } else {
    const zone = 1.5,
      w = count * zone,
      d = 5;
    ground(w + 2.6, d);
    for (let i = 0; i < count; i++) {
      // The zone drawing the most power is picked out.
      const busy = i === Math.min(1, count - 1);
      box(i * zone, 0, 0, zone, d, 1.6, "#cfd2c2", busy ? "#f0c36b" : "#f5f4ed", "#d3d0ba");
      face([[i * zone + 0.25, d, 0.3], [i * zone + zone - 0.25, d, 0.3], [i * zone + zone - 0.25, d, 1], [i * zone + 0.25, d, 1]], "#aad1ee");
      panels(i * zone, 0, 1.6, zone, d);
    }
    if (battery) box(w + 0.6, d - 2.6, 0, 1.1, 2.4, 1.1, "#c8ea9a", "#9fd17f", "#7fb560");
  }

  const xs = seen.map((p) => p[0]),
    ys = seen.map((p) => p[1]);
  const x = Math.min(...xs) - 0.3,
    y = Math.min(...ys) - 0.3;
  return (
    <svg className="model" viewBox={`${x.toFixed(2)} ${y.toFixed(2)} ${(Math.max(...xs) + 0.3 - x).toFixed(2)} ${(Math.max(...ys) + 0.3 - y).toFixed(2)}`} role="img" aria-label={label}>
      {shapes}
    </svg>
  );
}
