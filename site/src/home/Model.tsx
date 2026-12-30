// A small isometric building, drawn to match what the visitor picked. It is a
// picture only: the readings beside it are written as text.
import React from "react";

type P = [number, number, number];
const C = Math.cos(Math.PI / 6);
const flat = ([x, y, z]: P): [number, number] => [(x - y) * C, (x + y) / 2 - z];

export default function Model({ type, floors, zones, battery, label }: { type: "company" | "factory"; floors: number; zones: number; battery: boolean; label: string }) {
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

  if (type === "company") {
    // A shop office: a few floors, wider than it is tall.
    const w = 7,
      d = 4.6,
      floor = 0.85,
      h = floors * floor;
    ground(w + 1.8, d);
    for (let i = 0; i < floors; i++) {
      box(0, 0, i * floor, w, d, floor, "#d9d7c4", "#f5f4ed", "#dcd9c4");
      windows(w, d, floor, i * floor);
    }
    panels(0, 0, h, w, d);
    if (battery) box(w + 0.6, d - 1.4, 0, 0.9, 1.2, 1.1, "#c8ea9a", "#9fd17f", "#7fb560");
  } else {
    // A low, wide factory: most of what you see is roof.
    const zone = 1.5,
      w = zones * zone,
      d = 6.5,
      h = floors === 1 ? 1.3 : 2.1;
    ground(w + 2.6, d);
    for (let i = 0; i < zones; i++) {
      // The zone drawing the most power is picked out.
      const busy = i === Math.min(1, zones - 1);
      box(i * zone, 0, 0, zone, d, h, "#cfd2c2", busy ? "#f0c36b" : "#f5f4ed", "#d3d0ba");
      for (let f = 0; f < floors; f++) {
        const z = f * 1.0;
        face([[i * zone + 0.25, d, z + 0.25], [i * zone + zone - 0.25, d, z + 0.25], [i * zone + zone - 0.25, d, z + 0.8], [i * zone + 0.25, d, z + 0.8]], "#aad1ee");
      }
      panels(i * zone, 0, h, zone, d);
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
