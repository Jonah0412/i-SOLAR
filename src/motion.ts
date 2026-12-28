// How things look at a given moment: where the sun is, and how far each moving
// part has travelled. Shared by the 3D scene and the 2D plan.
import type { Move } from "./layout";
import { machines, reading, battery, statusAt } from "./data";
import { hourOf } from "./tariff";
import type { Factory } from "./models";

// Malaysia is close to the equator: sunrise about 07:15, sunset about 19:15.
export function sky(t: number) {
  const h = hourOf(t),
    clamp = (v: number) => Math.max(0, Math.min(1, v)),
    day = clamp(Math.min(h - 6.75, 19.75 - h)),
    p = clamp((h - 7.25) / 12),
    high = Math.sin(Math.PI * p),
    // Direction the light travels. At night a dim moon stands in for the sun.
    dir: [number, number, number] =
      day > 0 ? [-0.25 + 1.15 * p, -(0.35 + 0.55 * high), -0.3] : [0.4, -0.8, -0.3];
  return { day, night: 1 - day, dir, warm: day * (1 - high) ** 3 };
}

export type Scene = {
  t: number;
  // Per equipment slot of one site.
  status: string[];
  running: boolean[];
  soc: number;
};
export function sceneAt(model: Factory, t: number): Scene {
  const list = model.assets.map((a) => machines[a.sensor]),
    status = list.map((m) => statusAt(m, t));
  return {
    t,
    status,
    running: list.map(
      (m, j) =>
        status[j] !== "Offline" &&
        (m.battery ? battery(m, t).kw !== 0 : reading(m, t) > 0.05),
    ),
    soc: battery(list[11], t).soc,
  };
}

// The pose of a moving part after `s` seconds: offset, turn and scale about
// its pivot.
export function pose(m: Move, s: number, soc: number) {
  const k = ((s / (m.period || 1) + (m.phase || 0)) % 1 + 1) % 1,
    wave = Math.sin(2 * Math.PI * k),
    amp = m.amp || 0,
    p = { dx: 0, dy: 0, turn: 0, scale: 1, level: 1, fade: 1 };
  if (m.kind === "spin") p.turn = 2 * Math.PI * k;
  if (m.kind === "sway") p.turn = amp * wave;
  if (m.kind === "slide") p.dx = amp * wave;
  if (m.kind === "belt") p.dx = amp * k;
  if (m.kind === "walk") {
    p.dx = amp * wave;
    p.dy = 0.035 * Math.abs(Math.sin(s * 7));
  }
  if (m.kind === "drive") p.dx = amp * (2 * k - 1);
  // A ram that comes down and lifts again.
  if (m.kind === "press") p.dy = -amp * (0.5 - 0.5 * Math.cos(2 * Math.PI * k));
  if (m.kind === "puff") {
    p.dy = 1.7 * k;
    p.scale = 0.45 + 1.1 * k;
    p.fade = 1 - k;
  }
  if (m.kind === "level") p.level = Math.max(0.02, soc / 100);
  return p;
}
