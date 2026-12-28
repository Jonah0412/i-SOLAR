// Cutaway of the semiconductor factory floor, in the same part format as the
// exterior, so the 3D view and the 2D top view both draw it. One room for each
// step of the line, laid out in a U: 1 to 4 along the back, 5 to 7 returning
// along the front, with the support rooms down the right-hand side.
import { builder, QUARTER } from "./layout";

export const ROOM = { w: 34, d: 22 };

// Floor rectangle of each department, as [left, back, right, front], in the
// order of `departments`.
const floors = [
  [-17, -11, -10.5, -3],
  [-10.5, -11, -4, -3],
  [-4, -11, 2.5, -3],
  [2.5, -11, 9, -3],
  [3, -0.6, 9, 11],
  [-11, -0.6, 3, 11],
  [-17, -0.6, -11, 11],
  [9, -11, 17, -1],
  [9, -1, 17, 11],
];
export type Room = { x: number; z: number; w: number; d: number };
export function rooms(i: number): Room[] {
  const sign = i === 1 ? -1 : 1;
  return floors.map(([l, b, r, f]) => ({
    x: (sign * (l + r)) / 2,
    z: (b + f) / 2,
    w: r - l,
    d: f - b,
  }));
}

export function interior(i: number) {
  const { parts, labels, slot, box, cyl, ball, moving, fan } = builder(i);

  // Slab, floors and cutaway walls (low at the front so the view stays open).
  box(0, -0.45, 0, 34, 0.7, 22, "base");
  box(-4, -0.05, 0, 26, 0.1, 21.6, "floor");
  box(12.9, -0.05, 0, 7.8, 0.1, 21.6, "epoxy");
  box(-4, 0.004, -1.8, 25.6, 0.008, 2.4, "epoxy"); // the aisle
  box(0, 0.9, -10.9, 33.8, 1.8, 0.2, "wall");
  box(0, 1.84, -10.9, 33.8, 0.08, 0.24, "accent");
  box(-16.9, 0.9, 0, 0.2, 1.8, 21.8, "wall");
  box(-16.9, 1.84, 0, 0.24, 0.08, 21.8, "accent");
  box(16.9, 0.25, 0, 0.2, 0.5, 21.8, "wall");
  box(0, 0.25, 10.9, 33.8, 0.5, 0.2, "wall");
  // Glass between rooms, running front to back.
  const glass = (x: number, z: number, d: number) => {
    box(x, 0.55, z, 0.07, 1.1, d, "partition");
    box(x, 1.12, z, 0.11, 0.06, d, "galv");
    for (const e of [-d / 2, d / 2]) box(x, 0.57, z + e, 0.13, 1.16, 0.1, "galv");
  };
  for (const x of [-10.5, -4, 2.5]) glass(x, -6.9, 7.7);
  for (const x of [-11, 3]) glass(x, 5.1, 11.2);
  for (const [z, d] of [
    [-8.4, 4.6],
    [-3.3, 2.4],
    [2.3, 4.4],
    [8.4, 4.4],
  ])
    glass(9, z, d);
  // Low walls along the aisle, with a doorway into every room.
  for (const [from, to, z] of [
    [-17, -10.5, -3],
    [-10.5, -4, -3],
    [-4, 2.5, -3],
    [2.5, 9, -3],
    [-17, -11, -0.6],
    [-11, 3, -0.6],
    [3, 9, -0.6],
  ]) {
    const side = (to - from) / 2 - 1.2;
    for (const x of [from + side / 2, to - side / 2])
      box(x, 0.2, z, side, 0.4, 0.12, "wall");
  }
  for (const z of [-2.75, -0.85])
    box(-4, 0.012, z, 25.4, 0.006, 0.09, "hazard");
  for (const z of [-1, 3.5]) box(13, 0.4, z, 7.8, 0.8, 0.14, "wall");

  function tower(x: number, y: number, z: number) {
    cyl(x, y + 0.3, z, 0.07, 0.6, "steel");
    cyl(x, y + 0.66, z, 0.2, 0.14, "ledGreen");
    cyl(x, y + 0.81, z, 0.2, 0.14, "ledAmber");
    cyl(x, y + 0.96, z, 0.2, 0.14, "ledRed");
  }
  function monitor(x: number, y: number, z: number) {
    cyl(x, y + 0.2, z, 0.08, 0.4, "steel");
    box(x, y + 0.65, z, 0.8, 0.52, 0.07, "dark");
    box(x, y + 0.65, z + 0.045, 0.7, 0.42, 0.02, "screen");
    box(x, y + 0.05, z + 0.28, 0.6, 0.04, 0.24, "dark");
  }
  function cabinet(x: number, z: number, w: number, d: number) {
    box(x, 0.52, z, w, 0.92, d, "machine");
    box(x, 0.08, z, w - 0.2, 0.14, d - 0.2, "dark");
    box(x, 1.02, z, w + 0.08, 0.09, d + 0.08, "steel");
    box(x, 0.8, z + d / 2 + 0.01, w - 0.3, 0.1, 0.02, "accent");
    for (let q = -w / 2 + 0.55; q < w / 2 - 0.2; q += 0.9)
      box(x + q, 0.45, z + d / 2 + 0.01, 0.68, 0.45, 0.02, "louvre");
  }
  function trays(x: number, y: number, z: number, n: number) {
    for (let k = 0; k < n; k++) {
      box(x, y + k * 0.09, z, 0.72, 0.06, 0.5, k % 2 ? "tray" : "chip");
      if (k === n - 1)
        for (let a = -1; a <= 1; a++)
          for (let b = -1; b <= 1; b += 2)
            box(x + a * 0.21, y + k * 0.09 + 0.045, z + b * 0.11, 0.13, 0.03, 0.13, "gold");
    }
  }
  function reel(x: number, y: number, z: number) {
    cyl(x, y, z, 1.0, 0.08, "dark", { rx: QUARTER, sides: 24 });
    cyl(x, y, z + 0.06, 0.78, 0.05, "tray", { rx: QUARTER, sides: 24 });
    moving({ kind: "spin", x, y, z, axis: "z", period: 2.6 }, () => {
      for (let k = 0; k < 3; k++)
        box(x, y, z + 0.09, 0.07, 0.7, 0.02, "galv", {
          rz: (k * Math.PI) / 3,
        });
    });
    cyl(x, y, z + 0.12, 0.24, 0.05, "gold", { rx: QUARTER });
  }
  // A rotary turret with pick-up nozzles around its rim.
  function turret(x: number, y: number, z: number, r: number) {
    cyl(x, y + 0.2, z, r * 0.7, 0.4, "steel", { sides: 24 });
    moving({ kind: "spin", x, y, z, period: 5 }, () => spinning(x, y, z, r));
  }
  function spinning(x: number, y: number, z: number, r: number) {
    cyl(x, y + 0.48, z, r * 2, 0.16, "galv", { sides: 32 });
    cyl(x, y + 0.6, z, r * 1.1, 0.1, "accent", { sides: 24 });
    cyl(x, y + 0.75, z, r * 0.5, 0.24, "dark", { sides: 18 });
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8,
        px = x + Math.cos(a) * r * 0.9,
        pz = z + Math.sin(a) * r * 0.9;
      cyl(px, y + 0.5, pz, 0.16, 0.34, "dark");
      cyl(px, y + 0.3, pz, 0.07, 0.12, "gold");
    }
  }
  function gantry(x: number, y: number, z: number, span: number, depth: number) {
    for (const a of [-span / 2, span / 2]) {
      box(x + a, y + 0.45, z - depth / 2, 0.16, 0.9, 0.16, "steel");
      box(x + a, y + 0.92, z, 0.18, 0.16, depth + 0.2, "steel");
    }
    moving({ kind: "slide", x, y, z, amp: span * 0.3, period: 3.4 }, () => {
      box(x - span * 0.12, y + 1.04, z, 0.3, 0.14, depth + 0.1, "galv");
      box(x - span * 0.12, y + 0.82, z + 0.15, 0.42, 0.34, 0.4, "accent");
      for (const a of [-0.11, 0.11])
        cyl(x - span * 0.12 + a, y + 0.55, z + 0.15, 0.07, 0.3, "dark");
    });
  }

  // Turret ATE handler: bowl feeder, turret, test site and reel output.
  function turretHandler(x: number, z: number) {
    cabinet(x, z, 3.5, 2.2);
    turret(x - 0.1, 1.06, z, 0.82);
    cyl(x - 1.3, 1.26, z + 0.35, 0.72, 0.3, "steel", { sides: 24, top: 0.95 });
    cyl(x - 1.3, 1.42, z + 0.35, 0.8, 0.04, "gold", { sides: 24 });
    cyl(x - 1.3, 1.46, z + 0.35, 0.42, 0.14, "galv", { sides: 18, top: 0.12 });
    box(x - 0.85, 1.38, z + 0.2, 0.6, 0.07, 0.1, "steel");
    box(x + 1.15, 1.34, z + 0.35, 0.8, 0.52, 0.8, "accent");
    box(x + 1.15, 1.64, z + 0.35, 0.6, 0.08, 0.6, "dark");
    reel(x + 1.35, 1.65, z - 0.85);
    monitor(x - 1.2, 1.06, z - 0.8);
    tower(x + 0.45, 1.06, z - 0.9);
  }
  // Linear pick-and-place: conveyor tracks, gantry head and tray stackers.
  function linearHandler(x: number, z: number) {
    cabinet(x, z, 4.2, 1.9);
    for (const a of [-0.28, 0.28]) {
      box(x, 1.13, z + a, 3.9, 0.1, 0.09, "galv");
      box(x, 1.11, z + a + 0.13, 3.9, 0.04, 0.17, "dark");
    }
    moving({ kind: "belt", x, y: 1.17, z, amp: 0.34, period: 0.7 }, () => {
      for (let q = -1.5; q <= 1.5; q += 0.34)
        box(x + q, 1.17, z - 0.15, 0.18, 0.07, 0.18, "chip");
    });
    trays(x - 1.55, 1.1, z + 0.65, 5);
    trays(x + 1.55, 1.1, z + 0.65, 3);
    gantry(x, 1.06, z, 2.6, 1.3);
    monitor(x + 1.7, 1.06, z - 0.62);
    tower(x - 1.85, 1.06, z - 0.72);
  }
  // Hybrid ATE handler: small turret, robot arm, test head and tray output.
  function hybridHandler(x: number, z: number) {
    cabinet(x, z, 4.2, 2.3);
    turret(x - 1.3, 1.06, z, 0.6);
    cyl(x + 0.05, 1.22, z + 0.25, 0.62, 0.32, "dark", { sides: 24 });
    box(x + 0.05, 1.68, z + 0.25, 0.22, 0.75, 0.24, "hazard");
    ball(x + 0.05, 2.05, z + 0.25, 0.34, 0.34, "dark");
    moving(
      { kind: "sway", x: x + 0.05, y: 2, z: z + 0.25, amp: 0.75, period: 4.2 },
      () => {
        box(x - 0.35, 2.12, z + 0.25, 0.85, 0.18, 0.2, "hazard", { rz: 0.16 });
        ball(x - 0.76, 2.19, z + 0.25, 0.24, 0.24, "dark");
        cyl(x - 0.76, 1.97, z + 0.25, 0.09, 0.4, "steel");
        box(x - 0.76, 1.74, z + 0.25, 0.28, 0.07, 0.28, "dark");
      },
    );
    box(x + 1.25, 1.55, z - 0.25, 1.15, 0.95, 1.1, "machine");
    box(x + 1.25, 2.08, z - 0.25, 1.2, 0.12, 1.15, "accent");
    box(x + 1.25, 1.55, z + 0.31, 0.7, 0.5, 0.02, "screen");
    for (let q = -0.3; q <= 0.3; q += 0.2)
      cyl(x + 1.25 + q, 2.27, z - 0.45, 0.07, 0.32, "rubber");
    trays(x + 0.75, 1.1, z + 0.75, 4);
    trays(x + 1.6, 1.1, z + 0.75, 2);
    tower(x - 0.55, 1.06, z - 0.9);
  }

  function operator(x: number, z: number, amp: number, phase: number) {
    slot.j = -1;
    moving({ kind: "walk", x, y: 0, z, amp, period: 11, phase }, () => {
      cyl(x, 0.42, z, 0.34, 0.84, "suit", { top: 0.42 });
      ball(x, 0.98, z, 0.3, 0.32, "skin");
      ball(x, 1.08, z - 0.02, 0.34, 0.24, "suit");
    });
  }

  // 1. Wafer preparation: two dicing saws and a rack of wafers.
  slot.j = 12;
  for (const x of [-15.2, -12.3]) {
    cabinet(x, -6.6, 2.3, 1.9);
    cyl(x - 0.25, 1.1, -6.5, 1.3, 0.06, "tray", { sides: 32 });
    cyl(x - 0.25, 1.15, -6.5, 1.1, 0.03, "wafer", { sides: 32 });
    for (let q = -0.3; q <= 0.3; q += 0.2) {
      box(x - 0.25 + q, 1.17, -6.5, 0.015, 0.006, 0.86, "galv");
      box(x - 0.25, 1.17, -6.5 + q, 0.86, 0.006, 0.015, "galv");
    }
    for (const a of [-0.95, 0.55])
      box(x + a, 1.45, -7.15, 0.14, 0.8, 0.14, "steel");
    box(x - 0.2, 1.88, -7.15, 1.65, 0.14, 0.18, "steel");
    moving({ kind: "slide", x, y: 1.6, z: -6.6, amp: 0.42, period: 2.6 }, () => {
      box(x - 0.25, 1.66, -6.95, 0.34, 0.32, 0.6, "accent");
      cyl(x - 0.25, 1.4, -6.62, 0.4, 0.05, "galv", { rz: QUARTER, sides: 24 });
    });
    monitor(x + 0.75, 1.06, -7.0);
    tower(x + 0.85, 1.06, -5.95);
  }
  box(-13.75, 0.08, -9.3, 4.4, 0.14, 1.2, "dark");
  for (let x = -15.4; x <= -12; x += 1.1)
    for (let k = 0; k < 4; k++)
      cyl(x, 0.3 + k * 0.22, -9.3, 0.85, 0.07, k % 2 ? "wafer" : "tray", {
        sides: 24,
      });

  // 2. Die attach: two bonders feeding a curing oven.
  slot.j = 13;
  for (const x of [-8.85, -5.65]) {
    cabinet(x, -8.2, 2.3, 1.6);
    box(x, 1.12, -7.9, 2.1, 0.06, 0.3, "gold");
    for (const a of [-1, 1]) box(x + a, 1.45, -8.7, 0.12, 0.75, 0.12, "steel");
    box(x, 1.85, -8.7, 2.2, 0.14, 0.2, "steel");
    moving({ kind: "slide", x, y: 1.5, z: -8.2, amp: 0.6, period: 1.4 }, () => {
      box(x, 1.66, -8.45, 0.36, 0.3, 0.6, "accent");
      cyl(x, 1.38, -8.0, 0.09, 0.42, "dark");
    });
    cyl(x - 0.75, 1.13, -8.35, 0.62, 0.08, "wafer", { sides: 24 });
    tower(x + 0.9, 1.06, -8.75);
  }
  box(-7.25, 0.68, -4.9, 5.0, 1.2, 1.35, "cabinet");
  box(-7.25, 1.3, -4.9, 5.06, 0.07, 1.4, "steel");
  box(-7.25, 0.72, -4.21, 3.8, 0.42, 0.02, "dark");
  moving({ kind: "belt", x: -7.25, y: 0.72, z: -4.19, amp: 0.6, period: 2.4 }, () => {
    for (let q = -1.8; q <= 1.2; q += 0.6)
      box(-7.25 + q, 0.72, -4.19, 0.34, 0.14, 0.02, "gold");
  });
  box(-7.25, 0.36, -4.21, 4.4, 0.07, 0.02, "hazard");
  for (const x of [-8.8, -5.7]) cyl(x, 1.75, -4.9, 0.3, 0.85, "galv");

  // 3. Wire bonding: two rows of small, fast bonders.
  slot.j = 14;
  for (const z of [-8.3, -5.2])
    for (let k = 0; k < 4; k++) {
      const x = -3.0 + k * 1.5;
      box(x, 0.5, z, 1.05, 0.9, 1.05, "machine");
      box(x, 0.99, z, 1.1, 0.07, 1.1, "steel");
      cyl(x - 0.3, 1.25, z - 0.35, 0.07, 0.5, "steel");
      box(x - 0.15, 1.6, z - 0.35, 0.55, 0.38, 0.06, "dark");
      box(x - 0.15, 1.6, z - 0.31, 0.47, 0.3, 0.02, "screen");
      cyl(x + 0.36, 1.35, z - 0.2, 0.32, 0.1, "gold", { rz: QUARTER, sides: 20 });
      box(x, 1.05, z + 0.32, 0.9, 0.03, 0.2, "gold");
      moving(
        { kind: "slide", x, y: 1.2, z, amp: 0.13, period: 0.5, phase: k / 4 },
        () => {
          box(x, 1.26, z + 0.1, 0.3, 0.22, 0.4, "accent");
          cyl(x, 1.12, z + 0.32, 0.04, 0.16, "dark");
        },
      );
      if (k === 3) tower(x + 0.4, 1.02, z - 0.42);
    }

  // 4. Moulding: two heated presses with rams that close on the frames.
  slot.j = 15;
  for (const [x, phase] of [
    [4.25, 0],
    [7.25, 0.5],
  ]) {
    box(x, 0.45, -7.6, 2.3, 0.82, 1.9, "machine");
    box(x, 0.98, -7.6, 1.5, 0.22, 1.1, "dark");
    box(x, 0.98, -7.03, 1.36, 0.09, 0.03, "hazard");
    for (const a of [-0.92, 0.92])
      for (const b of [-0.68, 0.68])
        cyl(x + a, 1.75, -7.6 + b, 0.18, 1.75, "steel");
    box(x, 2.78, -7.6, 2.2, 0.38, 1.75, "accent");
    moving(
      { kind: "press", x, y: 1.9, z: -7.6, amp: 0.5, period: 5, phase },
      () => {
        box(x, 1.95, -7.6, 1.55, 0.36, 1.15, "galv");
        cyl(x, 2.34, -7.6, 0.34, 0.5, "steel");
      },
    );
    box(x, 0.6, -6.62, 0.9, 0.42, 0.04, "screen");
    cyl(x - 0.6, 0.3, -5.0, 0.7, 0.6, "tank", { sides: 20 });
    cyl(x + 0.3, 0.3, -5.0, 0.7, 0.6, "tank", { sides: 20 });
    tower(x + 0.95, 2.95, -8.25);
  }

  // 5. Trim and form: a forming press, its conveyor and a laser marker.
  slot.j = 16;
  box(5.4, 0.5, 2.0, 2.6, 0.9, 1.9, "machine");
  box(4.35, 1.75, 2.0, 0.42, 1.6, 1.3, "cabinet");
  box(5.25, 2.65, 2.0, 2.25, 0.42, 1.3, "cabinet");
  box(5.55, 1.03, 2.0, 1.1, 0.16, 0.9, "dark");
  moving({ kind: "press", x: 5.55, y: 1.9, z: 2.0, amp: 0.52, period: 1.6 }, () => {
    box(5.55, 1.95, 2.0, 0.85, 0.5, 0.7, "accent");
    cyl(5.55, 2.32, 2.0, 0.24, 0.3, "steel");
  });
  reel(3.75, 1.75, 3.1);
  cyl(3.75, 0.65, 3.0, 0.1, 1.4, "steel");
  tower(6.55, 1.06, 1.25);
  box(6.0, 0.72, 5.2, 5.0, 0.14, 0.75, "dark");
  for (const x of [3.8, 5.3, 6.8, 8.2]) box(x, 0.34, 5.2, 0.1, 0.66, 0.6, "steel");
  for (const z of [4.82, 5.58]) box(6.0, 0.86, z, 5.0, 0.08, 0.05, "galv");
  moving({ kind: "belt", x: 6, y: 0.85, z: 5.2, amp: 0.55, period: 1.1 }, () => {
    for (let q = -2.3; q <= 1.8; q += 0.55)
      box(6 + q, 0.85, 5.2, 0.3, 0.1, 0.3, "chip");
  });
  box(6.6, 0.75, 8.2, 2.2, 1.35, 1.6, "cabinet");
  box(6.6, 1.47, 8.2, 2.26, 0.08, 1.66, "accent");
  box(6.6, 1.0, 9.02, 0.8, 0.5, 0.02, "screen");
  box(5.7, 0.5, 9.02, 0.3, 0.3, 0.02, "hazard");
  trays(4.2, 0.1, 8.0, 7);
  trays(4.2, 0.1, 9.2, 4);

  // 6. Final test: the three handlers.
  slot.j = 8;
  turretHandler(-7.5, 2.4);
  slot.j = 9;
  linearHandler(-1.2, 2.4);
  slot.j = 10;
  hybridHandler(-6.6, 7.4);
  slot.j = -1;
  for (const x of [-1.5, 1.4]) {
    box(x, 0.72, 7.4, 2.5, 0.08, 1.1, "galv");
    for (const a of [-1.15, 1.15])
      for (const b of [-0.45, 0.45])
        box(x + a, 0.35, 7.4 + b, 0.07, 0.7, 0.07, "steel");
    monitor(x - 0.65, 0.76, 7.1);
    trays(x + 0.5, 0.8, 7.5, 3);
  }

  // 7. Tape, reel and packing: two taping machines, a bench and cartons.
  slot.j = 17;
  for (const z of [1.9, 4.8]) {
    cabinet(-14.3, z, 3.4, 1.4);
    box(-14.3, 1.12, z + 0.25, 3.1, 0.05, 0.22, "dark");
    moving({ kind: "belt", x: -14.3, y: 1.16, z: z + 0.25, amp: 0.4, period: 0.9 }, () => {
      for (let q = -1.4; q <= 1.0; q += 0.4)
        box(-14.3 + q, 1.17, z + 0.25, 0.2, 0.06, 0.16, "chip");
    });
    reel(-15.4, 1.75, z - 0.35);
    reel(-12.9, 1.75, z - 0.35);
    box(-14.2, 1.45, z - 0.2, 0.7, 0.6, 0.5, "accent");
    tower(-13.55, 1.06, z - 0.45);
  }
  box(-14.3, 0.72, 7.4, 3.8, 0.08, 1.1, "galv");
  for (const a of [-1.8, 1.8])
    for (const b of [-0.45, 0.45])
      box(-14.3 + a, 0.35, 7.4 + b, 0.07, 0.7, 0.07, "steel");
  for (let a = -1.4; a <= 1.4; a += 0.7) box(-14.3 + a, 0.94, 7.4, 0.5, 0.34, 0.5, "carton");
  for (const [x, levels] of [
    [-15.8, 3],
    [-14.8, 2],
    [-12.6, 3],
    [-11.7, 1],
  ])
    for (let k = 0; k < levels; k++) {
      box(x, 0.28 + k * 0.52, 9.6, 0.8, 0.48, 0.8, "carton");
      box(x, 0.28 + k * 0.52, 10.01, 0.3, 0.16, 0.01, "paint");
    }

  // People at work.
  operator(-12.0, -1.8, 3.2, 0.2);
  operator(-2.6, -1.8, 4.0, 0.55);
  operator(5.0, -1.8, 2.6, 0.9);
  operator(-4.0, 5.0, 1.8, 0.4);
  operator(-13.6, 6.2, 1.2, 0.7);
  operator(6.0, 6.5, 1.5, 0.1);
  operator(-1.0, -4.1, 2.2, 0.3);

  // Cleanroom air system: the supply duct along the back wall.
  slot.j = 1;
  box(-3.8, 2.25, -10.4, 25.4, 0.42, 0.55, "galv");
  for (let x = -15; x <= 7; x += 3.2) box(x, 2.0, -10.15, 0.7, 0.16, 0.5, "louvre");
  box(9.7, 2.25, -8.6, 0.55, 0.42, 4.1, "galv");
  slot.dx = 5;
  slot.dz = -1.5;
  box(5.75, 0.85, -5.2, 1.25, 1.6, 2.2, "cabinet");
  box(6.39, 0.9, -5.2, 0.03, 1.2, 1.8, "louvre");
  cyl(5.75, 1.72, -4.7, 0.75, 0.1, "dark", { sides: 24 });
  cyl(5.75, 1.72, -5.7, 0.75, 0.1, "dark", { sides: 24 });
  for (const z of [-4.7, -5.7]) fan(5.75, 1.8, z, 0.66, 1.2);
  slot.dx = slot.dz = 0;

  // Ceiling light runs, carried on the walls.
  slot.j = 2;
  box(-16.75, 1.62, 0, 0.1, 0.12, 20.4, "lamp");
  for (let x = -15; x <= 15; x += 2.5) {
    box(x, 1.62, -10.76, 1.5, 0.12, 0.08, "lamp");
    box(x, 0.54, 10.9, 1.2, 0.07, 0.14, "lamp");
  }

  slot.dx = 5;
  slot.dz = -1.5;
  // Plant room: compressor with receiver, chiller and pumps.
  slot.j = 0;
  box(10.4, 0.62, -6.3, 1.6, 1.2, 1.7, "cabinet");
  box(10.4, 1.26, -6.3, 1.66, 0.08, 1.76, "accent");
  box(10.4, 0.7, -5.44, 1.2, 0.8, 0.03, "louvre");
  cyl(10.4, 1.33, -6.3, 0.9, 0.06, "dark", { sides: 24 });
  fan(10.4, 1.39, -6.3, 0.82, 0.9);
  cyl(8.45, 0.72, -6.8, 0.95, 1.9, "tank", { rz: QUARTER, sides: 24 });
  for (const x of [7.75, 9.15]) box(x, 0.2, -6.8, 0.14, 0.4, 0.8, "dark");
  cyl(9.35, 1.15, -6.3, 0.14, 0.7, "pipe", { rz: QUARTER });
  slot.j = 3;
  box(10.3, 0.55, -4, 2.0, 0.9, 1.1, "machine");
  cyl(10.3, 1.18, -4, 0.55, 1.9, "galv", { rz: QUARTER, sides: 20 });
  box(9.5, 0.7, -3.43, 0.34, 0.3, 0.03, "screen");
  for (const z of [-4.3, -3.7])
    cyl(8.5, 0.6, z, 0.17, 1.6, "pipe", { rz: QUARTER });
  slot.j = 4;
  for (const x of [7.3, 8.35]) {
    box(x, 0.14, -4.6, 0.7, 0.14, 1.1, "dark");
    cyl(x, 0.45, -4.4, 0.44, 0.6, "pipe", { rx: QUARTER, sides: 18 });
    cyl(x, 0.45, -4.95, 0.54, 0.24, "steel", { rx: QUARTER, sides: 20 });
    cyl(x, 0.9, -4.95, 0.15, 0.8, "galv");
    cyl(x, 0.45, -4.06, 0.3, 0.07, "galv", { rx: QUARTER, sides: 18 });
    moving({ kind: "spin", x, y: 0.45, z: -4.0, axis: "z", period: 0.8 }, () => {
      for (const rz of [0, QUARTER])
        box(x, 0.45, -4.01, 0.05, 0.42, 0.02, "hazard", { rz });
    });
  }
  cyl(7.85, 1.3, -4.95, 0.18, 1.6, "galv", { rz: QUARTER });

  slot.dz = 1.6;
  // Power room: solar inverters, meter and switchboard.
  slot.j = 7;
  for (let k = 0; k < 3; k++) {
    const x = 6 + k * 1.05;
    box(x, 0.95, -1.15, 0.9, 1.5, 0.55, "cabinet");
    box(x, 1.45, -0.86, 0.45, 0.24, 0.03, "screen");
    box(x, 1.1, -0.86, 0.6, 0.06, 0.03, "ledGreen");
    box(x, 0.65, -0.86, 0.66, 0.5, 0.02, "louvre");
  }
  box(9.9, 0.85, -0.3, 1.5, 1.6, 0.6, "machine");
  box(9.9, 1.3, 0.02, 0.7, 0.4, 0.03, "screen");
  box(9.9, 0.7, 0.02, 1.2, 0.08, 0.03, "gold");
  box(8.5, 0.04, 1.2, 5.4, 0.05, 0.3, "galv"); // cable tray

  slot.dz = 1.4;
  // The ESS container cut open: two rows of racks and the power converter.
  slot.j = 11;
  box(7.5, 0.02, 5.67, 4.3, 0.04, 3.55, "dark");
  box(7.5, 0.045, 5.65, 4.1, 0.01, 0.75, "galv"); // aisle
  box(7.5, 1.05, 3.9, 4.3, 2.0, 0.08, "essBody"); // back wall
  box(7.5, 0.16, 7.44, 4.3, 0.24, 0.08, "essBody"); // front, cut low
  for (const x of [5.35, 9.65]) {
    box(x, 0.3, 5.67, 0.08, 0.52, 3.55, "essBody");
    box(x, 2.08, 5.67, 0.09, 0.09, 3.6, "dark");
    for (const z of [3.9, 7.44]) box(x, 1.05, z, 0.11, 2.1, 0.11, "dark");
  }
  box(7.5, 2.08, 3.9, 4.3, 0.09, 0.09, "dark");
  box(8.9, 2.3, 3.95, 1.0, 0.36, 0.42, "cabinet"); // cooling unit
  fan(8.9, 2.5, 3.95, 0.38, 0.9);
  for (const z of [4.55, 6.75])
    for (let k = 0; k < 4; k++) {
      const x = 6.05 + k * 0.95;
      box(x, 0.93, z, 0.82, 1.7, 0.85, "cell");
      box(x, 1.82, z, 0.86, 0.08, 0.89, "galv");
      for (let y = 0.3; y < 1.6; y += 0.32) {
        box(x, y, z + 0.44, 0.68, 0.2, 0.02, "dark");
        box(x + 0.24, y, z + 0.455, 0.09, 0.05, 0.01, "ledGreen");
      }
      box(x, 1.875, z, 0.5, 0.03, 0.12, "ledGreen");
      // Charge level strip.
      box(x - 0.29, 0.93, z + 0.447, 0.1, 1.44, 0.012, "dark");
      moving(
        { kind: "level", x: x - 0.29, y: 0.23, z: z + 0.462, axis: "y" },
        () => box(x - 0.29, 0.93, z + 0.462, 0.07, 1.4, 0.012, "ledGreen"),
      );
    }
  box(10.55, 0.75, 5.65, 1.0, 1.35, 1.7, "machine");
  box(10.55, 1.47, 5.65, 1.05, 0.09, 1.75, "accent");
  box(10.02, 1.0, 5.65, 0.03, 0.34, 0.7, "screen");

  slot.dx = slot.dz = 0;

  return { parts, labels, size: ROOM };
}
