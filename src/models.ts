// Right-handed coordinates in metres, Y up. sensor indexes the simulated data adapter.
import { assetId } from "./data";
export type Point = [number, number, number];
export type View = "outside" | "inside";
export type Camera = {
  span: number;
  center: Point;
  alpha: number;
  beta: number;
};
export type Factory = {
  url: string;
  scale: number;
  views: Record<View, Camera>;
  assets: {
    equipmentId: string;
    node: string;
    sensor: number;
    // Marker position in each view, or null where the asset is not visible.
    position: Point | null;
    inside: Point | null;
  }[];
};
// One row per asset slot: exterior marker, interior marker.
const points: [Point | null, Point | null][] = [
  [[-6, 3.8, 3], [14.9, 1.6, -7.8]], // air compressor
  [[-2, 3.8, 3], [10.75, 2.2, -6.7]], // cleanroom air system
  [[-4, 3.6, 5], [12.5, 1.75, -10.76]], // lighting
  [[6, 3.1, -4], [15.3, 1.6, -5.5]], // chiller
  [[6, 1.3, 3], [12.85, 1.3, -6.2]], // water pump
  [[8, 2, 1], null], // cooling tower
  [[-7, 4.5, -4], null], // rooftop air handling unit
  [[-1, 4, -4], [12.05, 1.9, 0.45]], // solar meter
  [null, [-7.5, 2.3, 2.4]], // turret ATE handler
  [null, [-1.2, 2.3, 2.5]], // linear pick-and-place
  [null, [-6.6, 2.5, 7.4]], // hybrid ATE handler
  [[5.75, 0.25, 6.85], [12.5, 2.1, 5.95]], // ESS container
  [null, [-13.75, 2, -6.6]], // wafer saw
  [null, [-7.25, 2, -7.6]], // die bonder bank
  [null, [-0.75, 1.9, -6.7]], // wire bonder bank
  [null, [5.75, 3, -7.6]], // moulding press
  [null, [5.4, 2.9, 2]], // trim and form press
  [null, [-14.3, 2.1, 3.3]], // tape and reel machine
];
export const models: Factory[] = [0, 1, 2].map((i) => {
  // Factory B is mirrored; Factory C's front hall is one metre taller.
  const place = (p: Point | null, raise = 0): Point | null =>
    p && [i === 1 ? -p[0] : p[0], p[1] + raise, p[2]];
  return {
    url: "",
    scale: 1,
    views: {
      outside: { span: 35, center: [0, 1, 0], alpha: 1.01, beta: 0.93 },
      inside: { span: 40, center: [0, 0.6, 0], alpha: 1.36, beta: 0.74 },
    },
    assets: points.map(([out, inside], j) => ({
      equipmentId: "F" + (i + 1) + "-EQ" + (j + 1),
      node: "Machine_" + j,
      sensor: assetId(i, j),
      position: place(out, i === 2 && j < 3 ? 1 : 0),
      inside: place(inside),
    })),
  };
});
