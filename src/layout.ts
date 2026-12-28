// The fictional site as plain data, in metres (Y up). The 3D scene and the 2D
// plan both draw from this list, so the two views cannot drift apart.
export type Tex =
  | "asphalt"
  | "concrete"
  | "grass"
  | "roof"
  | "cladding"
  | "solar"
  | "louvre"
  | "tile";

export type Mat = {
  color: string;
  tex?: Tex;
  shine?: number;
  glow?: string;
  alpha?: number;
};

export const accents = ["#6b6b1f", "#c46a2c", "#3f6d8f"];

export function materials(i: number): Record<string, Mat> {
  return {
    base: { color: "#27333f" },
    asphalt: { color: "#424a53", tex: "asphalt" },
    concrete: { color: "#a4a9aa", tex: "concrete" },
    grass: { color: "#4d6b45", tex: "grass" },
    kerb: { color: "#c2c5c3" },
    paint: { color: "#e9eceb" },
    hazard: { color: "#d9a62e" },
    cladding: { color: "#ccd2d4", tex: "cladding", shine: 0.12 },
    plinth: { color: "#6f777c", tex: "concrete" },
    roof: { color: "#9aa2a8", tex: "roof", shine: 0.1 },
    parapet: { color: "#e1e4e4" },
    accent: { color: accents[i], shine: 0.2 },
    glass: { color: "#26435c", shine: 0.9 },
    door: { color: "#8d979e", tex: "louvre", shine: 0.15 },
    steel: { color: "#aab3ba", shine: 0.5 },
    galv: { color: "#c3c9cc", shine: 0.35 },
    cabinet: { color: "#dde1e0", shine: 0.2 },
    louvre: { color: "#b9c0c3", tex: "louvre" },
    dark: { color: "#2a3137", shine: 0.2 },
    frame: { color: "#c9d1d6", shine: 0.5 },
    essBody: { color: "#dfe6e8", tex: "cladding", shine: 0.25 },
    wafer: { color: "#6b7fb0", shine: 0.6 },
    carton: { color: "#b98d57" },
    solar: { color: "#2a4a80", tex: "solar", shine: 0.8 },
    tank: { color: "#e4e7e6", shine: 0.45 },
    pipe: { color: accents[i], shine: 0.5 },
    rubber: { color: "#15191d" },
    carWhite: { color: "#e6e9ea", shine: 0.7 },
    carRed: { color: "#a5383a", shine: 0.7 },
    carBlue: { color: "#2f5d92", shine: 0.7 },
    leaf: { color: "#3f6b3e" },
    leafLight: { color: "#578049" },
    trunk: { color: "#5d4a39" },
    lamp: { color: "#fff0c4", glow: "#8a7440" },
    // Interior finishes.
    floor: { color: "#c9d3d8", tex: "tile", shine: 0.25 },
    epoxy: { color: "#7f8a90", tex: "concrete", shine: 0.2 },
    wall: { color: "#e3e7e8" },
    partition: { color: "#9fd0e6", shine: 0.9, alpha: 0.35 },
    machine: { color: "#eef1f2", shine: 0.45 },
    screen: { color: "#0d2a3f", glow: "#0e4a63", shine: 0.9 },
    chip: { color: "#20252b", shine: 0.5 },
    tray: { color: "#3b4a57", shine: 0.2 },
    gold: { color: "#d2a640", shine: 0.6 },
    cell: { color: "#39434c", shine: 0.3 },
    ledGreen: { color: "#3fe3a0", glow: "#1d8a5c" },
    ledAmber: { color: "#ffb64b", glow: "#8a5c14" },
    ledRed: { color: "#ff606d", glow: "#8a2630" },
    suit: { color: "#cfe3f5" },
    skin: { color: "#c99677" },
    steam: { color: "#f1f5f7", alpha: 0.4 },
    pool: { color: "#000000", glow: "#ffd98a", alpha: 0.2 },
  };
}

export type Part = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  mat: string;
  // Equipment slot (0 to 7) this part belongs to, or -1 for scenery.
  j: number;
  // Cylinders: `w` is the bottom diameter and `d` the top diameter.
  shape: "box" | "cyl" | "ball";
  sides?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  move?: Move;
};

// Parts sharing a move's id turn, slide or grow together about its pivot.
export type Move = {
  id?: number;
  kind: "spin" | "sway" | "slide" | "belt" | "walk" | "puff" | "level" | "drive" | "press";
  x: number;
  y: number;
  z: number;
  axis?: "x" | "y" | "z";
  // Seconds for one cycle, and how far it travels in metres or radians.
  period?: number;
  amp?: number;
  phase?: number;
};

export type Label = { x: number; z: number; text: string };

export const SITE = { w: 27, d: 20 };

export const QUARTER = Math.PI / 2;
type Extra = Partial<Pick<Part, "rx" | "ry" | "rz" | "sides">>;

// Drawing helpers shared by the exterior and interior layouts. Factory B is
// mirrored. Set `slot.j` before drawing parts that belong to an asset.
export function builder(i: number) {
  const parts: Part[] = [],
    labels: Label[] = [],
    sign = i === 1 ? -1 : 1,
    // dx and dz shift a whole group of parts before it is mirrored.
    slot: { j: number; move?: Move; dx: number; dz: number } = {
      j: -1,
      dx: 0,
      dz: 0,
    };
  let moves = 0;
  // Draws parts that move together. Mirrored sites mirror the pivot too.
  function moving(move: Move, draw: () => void) {
    slot.move = {
      ...move,
      x: (move.x + slot.dx) * sign,
      z: move.z + slot.dz,
      id: ++moves,
    };
    draw();
    slot.move = undefined;
  }
  function add(
    shape: Part["shape"],
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: string,
    extra: Extra = {},
  ) {
    parts.push({
      x: (x + slot.dx) * sign,
      y,
      z: z + slot.dz,
      w,
      h,
      d,
      mat,
      j: slot.j,
      shape,
      move: slot.move,
      ...extra,
    });
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: string,
    extra?: Extra,
  ) => add("box", x, y, z, w, h, d, mat, extra);
  const cyl = (
    x: number,
    y: number,
    z: number,
    dia: number,
    h: number,
    mat: string,
    extra: Extra & { top?: number } = {},
  ) => add("cyl", x, y, z, dia, h, extra.top ?? dia, mat, extra);
  const ball = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    mat: string,
  ) => add("ball", x, y, z, w, h, w, mat);
  // Flat block letters, E and S, centred on (x, z) and reading towards +x.
  function lettering(x: number, y: number, z: number, text: string) {
    const w = 0.44,
      d = 0.76,
      t = 0.12,
      step = w + 0.2,
      total = text.length * step - 0.2,
      // Each stroke as left, top, width, depth within the letter.
      strokes: Record<string, number[][]> = {
        E: [
          [0, 0, t, d],
          [0, 0, w, t],
          [0, (d - t) / 2, w * 0.82, t],
          [0, d - t, w, t],
        ],
        S: [
          [0, 0, w, t],
          [0, 0, t, d / 2],
          [0, (d - t) / 2, w, t],
          [w - t, d / 2, t, d / 2],
          [0, d - t, w, t],
        ],
      };
    [...text].forEach((c, k) => {
      for (const [left, top, sw, sd] of strokes[c])
        box(
          x + sign * (k * step + left + sw / 2 - total / 2),
          y,
          z - d / 2 + top + sd / 2,
          sw,
          0.02,
          sd,
          "accent",
        );
    });
  }
  // Blades that turn about the vertical through (x, z).
  function fan(x: number, y: number, z: number, dia: number, period: number) {
    moving({ kind: "spin", x, y, z, period }, () => {
      for (let k = 0; k < 3; k++)
        box(x, y, z, dia * 0.12, 0.025, dia * 0.92, "steel", {
          ry: (k * Math.PI) / 3,
        });
    });
  }
  return { parts, labels, sign, slot, box, cyl, ball, moving, fan, lettering };
}

export function layout(i: number) {
  const { parts, labels, sign, slot, box, cyl, ball, moving, fan, lettering } =
    builder(i);

  // Ground, roads and paving.
  box(0, -0.6, 0, 27, 0.9, 20, "base");
  box(0, -0.1, 0, 27, 0.12, 20, "grass");
  for (const z of [-7.75, 7.85]) box(0, -0.02, z, 24.6, 0.06, 1.7, "asphalt");
  for (const x of [-11.45, 2.05, 11.45])
    box(x, -0.015, 0.05, 1.7, 0.06, 17.3, "asphalt");
  box(-4.5, -0.025, -0.3, 12.3, 0.06, 1.9, "asphalt");
  box(-4.5, -0.03, -3.6, 11.4, 0.07, 6, "concrete");
  box(-4.5, -0.03, 3.6, 11.4, 0.07, 6.6, "concrete");
  box(6.8, -0.03, -3.6, 7.3, 0.07, 6.2, "concrete");
  box(6.8, -0.03, 3, 7.3, 0.07, 6.2, "concrete");
  for (let x = -10; x <= 10; x += 2.4)
    for (const z of [-7.75, 7.85])
      box(x, 0.03, z, 1.1, 0.012, 0.09, "paint");
  for (let z = -5.8; z <= 6; z += 2.4)
    for (const x of [-11.45, 2.05, 11.45])
      box(x, 0.035, z, 0.09, 0.012, 1.1, "paint");
  for (let k = 0; k < 5; k++)
    box(2.05, 0.04, 6.2 + k * 0.22, 1.4, 0.012, 0.11, "paint");
  // Parking bays.
  for (let x = -9.3; x <= -0.2; x += 1.3)
    box(x, 0.02, 6.4, 0.06, 0.012, 1.25, "paint");

  function hall(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    at: number,
    name: string,
    labelAt: "top" | "bottom" = "bottom",
  ) {
    slot.j = at;
    // Bottom or top left corner of the roof, clear of the equipment markers.
    labels.push({
      x: x * sign - w / 2 + 0.3,
      z: labelAt === "top" ? z - d / 2 + 0.8 : z + d / 2 - 0.35,
      text: name,
    });
    box(x, 0.17, z, w + 0.14, 0.34, d + 0.14, "plinth");
    box(x, h / 2 + 0.1, z, w, h - 0.2, d, "cladding");
    box(x, h - 0.38, z, w + 0.04, 0.22, d + 0.04, "accent");
    box(x, h + 0.03, z, w - 0.1, 0.06, d - 0.1, "roof");
    // Parapet upstand around the roof edge.
    for (const s of [-1, 1]) {
      box(x, h + 0.11, z + (s * d) / 2, w + 0.12, 0.22, 0.12, "parapet");
      box(x + (s * w) / 2, h + 0.11, z, 0.12, 0.22, d - 0.12, "parapet");
    }
    // Ribbon glazing with mullions on the two visible faces.
    const gy = h - 0.95;
    box(x, gy, z + d / 2, w - 0.8, 0.5, 0.06, "glass");
    box(x + w / 2, gy, z, 0.06, 0.5, d - 0.8, "glass");
    for (let q = -w / 2 + 0.4; q <= w / 2 - 0.35; q += 0.78)
      box(x + q, gy, z + d / 2 + 0.04, 0.05, 0.54, 0.03, "galv");
    for (let q = -d / 2 + 0.4; q <= d / 2 - 0.35; q += 0.78)
      box(x + w / 2 + 0.04, gy, z + q, 0.03, 0.54, 0.05, "galv");
    // Downpipes.
    for (const q of [-w / 2 + 0.1, 0, w / 2 - 0.1])
      cyl(x + q, h / 2, z + d / 2 + 0.07, 0.09, h - 0.4, "galv");
  }
  function dock(x: number, z: number) {
    box(x, 0.79, z, 1.25, 1.28, 0.08, "door");
    box(x, 1.47, z + 0.03, 1.4, 0.1, 0.1, "dark");
    box(x, 1.75, z + 0.3, 1.6, 0.07, 0.62, "galv");
    for (const s of [-0.7, 0.7])
      box(x + s, 0.3, z + 0.08, 0.12, 0.6, 0.14, "hazard");
  }
  function panels(
    x: number,
    y: number,
    z: number,
    cols: number,
    rows: number,
  ) {
    for (let a = 0; a < cols; a++)
      for (let k = 0; k < rows; k++) {
        const X = x + a * 1.06,
          Z = z + k * 1.45,
          tilt = { rx: 0.17 };
        box(X, y, Z, 1.02, 0.06, 1.12, "frame", tilt);
        box(X, y + 0.038, Z, 0.95, 0.02, 1.05, "solar", tilt);
        box(X, y - 0.14, Z - 0.42, 0.9, 0.16, 0.06, "steel");
      }
  }
  // A packaged rooftop unit: casing, louvred side and two axial fans.
  function airUnit(x: number, y: number, z: number, at: number) {
    slot.j = at;
    for (const s of [-0.9, 0.9]) box(x, y + 0.08, z + s, 1.9, 0.14, 0.18, "dark");
    box(x, y + 0.53, z, 1.75, 0.78, 2.4, "cabinet");
    box(x + 0.89, y + 0.52, z, 0.03, 0.58, 2.1, "louvre");
    box(x, y + 0.52, z + 1.21, 1.45, 0.58, 0.03, "louvre");
    for (const q of [-0.57, 0.57]) {
      cyl(x, y + 0.98, z + q, 0.98, 0.14, "galv", { sides: 24 });
      cyl(x, y + 1.06, z + q, 0.82, 0.03, "rubber", { sides: 24 });
      fan(x, y + 1.09, z + q, 0.8, 1.1);
      cyl(x, y + 1.11, z + q, 0.18, 0.05, "galv");
    }
  }

  const taller = i === 2 ? 1 : 0;
  hall(-4.5, -3.6, 10.2, 5.1, 3.55, 7, "Hall 1");
  hall(-4.5, 3, 10.2, 5, 3.1 + taller, 1, "Hall 2", "top");
  hall(6.5, -3.6, 6, 5, 2.35, 3, "Plant room");

  slot.j = 7;
  for (const x of [-7.6, -5.1, -2.6, -0.4]) dock(x, -1.02);
  slot.j = 1;
  for (const x of [-7.9, -4.5, -1.1]) dock(x, 5.54);
  slot.j = 3;
  for (const x of [5, 6.5, 8]) dock(x, -1.07);

  slot.j = 7;
  panels(-6, 3.88, -5.1, 6, 3);
  box(-3.3, 3.67, -1.42, 6.4, 0.08, 0.22, "galv"); // cable tray
  box(0.25, 3.78, -1.75, 0.55, 0.34, 0.45, "cabinet"); // combiner box
  airUnit(-8, 3.57, -3.7, 6);
  // Supply duct from the air handling unit down the rear edge.
  box(-8, 3.82, -5.45, 0.62, 0.42, 1.1, "galv");
  box(-8.75, 3.82, -5.75, 0.9, 0.42, 0.5, "galv");

  airUnit(5, 2.37, -3.7, 3);
  airUnit(7.6, 2.37, -3.7, 3);
  for (const z of [-5.25, -2.1]) {
    cyl(6.3, 2.62, z, 0.2, 3.5, "pipe", { rz: QUARTER });
    for (const x of [4.6, 6.3, 8]) box(x, 2.47, z, 0.08, 0.16, 0.3, "dark");
  }

  // Compressor set: enclosure, two air receivers and pipework.
  const y = 3.13 + taller;
  slot.j = 0;
  box(-7.9, y + 0.08, 3, 1.7, 0.12, 2.3, "dark");
  box(-7.9, y + 0.62, 3, 1.5, 0.96, 2.05, "cabinet");
  box(-7.9, y + 0.62, 4.04, 1.2, 0.7, 0.03, "louvre");
  box(-7.14, y + 0.62, 2.6, 0.03, 0.7, 0.9, "louvre");
  box(-7.14, y + 0.82, 3.6, 0.04, 0.24, 0.34, "dark");
  box(-7.9, y + 1.14, 3, 1.56, 0.08, 2.11, "galv");
  box(-7.9, y + 0.98, 3, 1.53, 0.09, 2.08, "accent");
  box(-8.15, y + 1.2, 2.55, 0.7, 0.06, 0.8, "louvre");
  cyl(-7.55, y + 1.36, 3.6, 0.3, 0.38, "steel", { sides: 16 });
  cyl(-7.55, y + 1.58, 3.6, 0.42, 0.07, "dark", { sides: 16 });
  for (const z of [2.35, 3.65]) {
    cyl(-6.2, y + 0.6, z, 0.82, 1.06, "tank", { sides: 24 });
    ball(-6.2, y + 1.13, z, 0.82, 0.34, "tank");
    cyl(-6.2, y + 0.9, z, 0.85, 0.09, "accent", { sides: 24 });
    cyl(-6.2, y + 1.4, z, 0.1, 0.26, "steel");
  }
  cyl(-6.2, y + 1.52, 3, 0.12, 1.3, "pipe", { rx: QUARTER });
  cyl(-6.68, y + 0.3, 3, 0.12, 0.95, "pipe", { rz: QUARTER });

  slot.j = 1;
  panels(-4.7, y + 0.28, 1.55, 5, 3);
  slot.j = 2;
  box(-4, y - 0.12, 5.6, 9, 0.06, 0.1, "lamp");
  for (let x = -8; x <= 0; x += 2) {
    box(x, y - 0.18, 5.6, 0.34, 0.14, 0.2, "dark");
    box(x, y - 0.27, 5.62, 0.26, 0.05, 0.16, "lamp");
  }

  // Pump skid in the utility yard.
  slot.j = 4;
  labels.push({ x: sign > 0 ? 3.8 : -6.6, z: 0.95, text: "Utility yard" });
  box(6.2, 0.1, 2.75, 5.4, 0.18, 4.7, "concrete");
  for (const x of [4.3, 5.55, 6.8]) {
    box(x, 0.26, 2.95, 0.82, 0.14, 2.05, "dark");
    cyl(x, 0.68, 3.35, 0.62, 1.0, "pipe", { rx: QUARTER, sides: 18 });
    for (let k = 0; k < 4; k++)
      cyl(x, 0.68, 3.05 + k * 0.18, 0.68, 0.05, "pipe", {
        rx: QUARTER,
        sides: 18,
      });
    cyl(x, 0.68, 3.92, 0.5, 0.16, "dark", { rx: QUARTER, sides: 18 });
    cyl(x, 0.68, 2.55, 0.34, 0.6, "steel", { rx: QUARTER });
    cyl(x, 0.68, 2.2, 0.72, 0.3, "steel", { rx: QUARTER, sides: 20 });
    cyl(x, 1.08, 2.2, 0.2, 0.55, "galv");
    cyl(x, 1.35, 1.88, 0.2, 0.75, "galv", { rx: QUARTER });
    ball(x, 1.35, 2.2, 0.26, 0.26, "galv");
    cyl(x, 1.14, 2.2, 0.32, 0.08, "dark");
  }
  cyl(5.85, 1.35, 1.52, 0.3, 3.9, "galv", { rz: QUARTER, sides: 16 });
  for (const x of [4.3, 5.55, 6.8])
    cyl(x, 1.35, 1.52, 0.4, 0.09, "steel", { rz: QUARTER });
  box(3.55, 0.65, 4.55, 0.55, 0.9, 0.35, "cabinet");
  // Guard rail along the yard's front edge.
  for (let x = 3.6; x <= 8.8; x += 0.86)
    box(x, 0.52, 5.02, 0.05, 0.68, 0.05, "hazard");
  box(6.18, 0.84, 5.02, 5.2, 0.05, 0.05, "hazard");

  // Cooling towers.
  slot.j = 5;
  for (const z of [1.45, 3.65]) {
    cyl(8.42, 0.34, z, 1.9, 0.34, "dark", { sides: 28 });
    cyl(8.42, 0.66, z, 1.72, 0.3, "louvre", { sides: 28 });
    cyl(8.42, 1.38, z, 1.82, 1.16, "tank", { sides: 28, top: 1.5 });
    cyl(8.42, 1.99, z, 1.56, 0.08, "accent", { sides: 28 });
    cyl(8.42, 2.16, z, 1.18, 0.3, "galv", { sides: 28, top: 1.3 });
    cyl(8.42, 2.32, z, 1.14, 0.02, "rubber", { sides: 28 });
    fan(8.42, 2.345, z, 1.12, 1.4);
    cyl(8.42, 2.38, z, 0.24, 0.07, "galv");
    // Vapour rising from a running tower.
    for (let k = 0; k < 5; k++)
      moving(
        { kind: "puff", x: 8.42, y: 2.6, z, period: 4.5, phase: k / 5 },
        () => ball(8.42 + 0.12 * ((k % 3) - 1), 2.6, z, 0.75, 0.55, "steam"),
      );
    cyl(7.45, 0.55, z, 0.22, 0.6, "pipe", { rz: QUARTER });
  }
  cyl(7.2, 0.55, 2.55, 0.22, 2.4, "pipe", { rx: QUARTER });

  // Energy storage system: a container, its cooling and the power converter.
  slot.j = 11;
  box(6.15, 0.07, 6.12, 5.9, 0.12, 1.55, "plinth");
  box(5.75, 1.0, 6.12, 4.44, 1.56, 1.29, "essBody");
  box(5.75, 1.81, 6.12, 4.44, 0.04, 1.29, "machine");
  // Steel frame and corner feet.
  for (const x of [3.52, 7.98]) {
    for (const z of [5.47, 6.77]) {
      box(x, 1.0, z, 0.1, 1.66, 0.1, "dark");
      box(x, 0.17, z, 0.22, 0.1, 0.22, "dark");
    }
    for (const y of [0.23, 1.82]) box(x, y, 6.12, 0.09, 0.09, 1.3, "dark");
  }
  for (const z of [5.47, 6.77])
    for (const y of [0.23, 1.82]) box(5.75, y, z, 4.46, 0.09, 0.09, "dark");
  // Battery compartment doors with lock rods and handles.
  for (const x of [3.98, 4.69, 5.4, 6.11]) {
    box(x, 0.9, 6.778, 0.66, 1.22, 0.025, "machine");
    cyl(x + 0.19, 0.9, 6.81, 0.035, 1.3, "steel");
    box(x + 0.13, 0.82, 6.825, 0.16, 0.045, 0.03, "dark");
  }
  box(6.66, 1.12, 6.785, 0.28, 0.26, 0.02, "hazard");
  box(6.66, 0.7, 6.785, 0.28, 0.34, 0.02, "screen");
  box(7.38, 0.9, 6.785, 0.98, 1.14, 0.025, "louvre");
  // Charge level along the top of the doors: the lit part follows the ESS.
  box(5.75, 1.65, 6.778, 4.2, 0.14, 0.02, "dark");
  moving({ kind: "level", x: 3.7, y: 1.65, z: 6.795, axis: "x" }, () =>
    box(5.75, 1.65, 6.795, 4.1, 0.09, 0.015, "ledGreen"),
  );
  // Cooling: a wall unit at one end and two roof fans.
  box(8.09, 0.95, 6.12, 0.18, 1.15, 0.9, "cabinet");
  box(8.19, 0.95, 6.12, 0.02, 0.85, 0.7, "louvre");
  for (const x of [6.6, 7.45]) {
    cyl(x, 1.89, 6.12, 0.72, 0.12, "cabinet", { sides: 24 });
    cyl(x, 1.955, 6.12, 0.58, 0.02, "rubber", { sides: 24 });
    fan(x, 1.98, 6.12, 0.56, 0.9);
    cyl(x, 2.0, 6.12, 0.14, 0.04, "galv");
  }
  // "ESS" on the roof, readable from above on mirrored sites too.
  lettering(4.65, 1.845, 6.12, "ESS");
  // Power converter and the cable run into it.
  box(8.85, 0.66, 6.12, 0.85, 1.0, 1.0, "cabinet");
  box(8.85, 1.2, 6.12, 0.9, 0.07, 1.05, "accent");
  box(8.85, 0.85, 6.64, 0.4, 0.28, 0.03, "screen");
  box(8.35, 0.22, 6.45, 0.4, 0.08, 0.14, "galv");

  // Vehicles.
  slot.j = -1;
  function wheels(x: number, z: number, along: number, across: number) {
    for (const a of [-along, along])
      for (const s of [-across, across])
        cyl(x + a, 0.17, z + s, 0.32, 0.14, "rubber", {
          rx: QUARTER,
          sides: 14,
        });
  }
  function car(x: number, z: number, paint: string) {
    box(x, 0.32, z, 0.66, 0.26, 1.18, paint);
    box(x, 0.55, z - 0.06, 0.6, 0.22, 0.62, "glass");
    box(x, 0.68, z - 0.08, 0.58, 0.05, 0.48, paint);
    for (const a of [-0.38, 0.38])
      for (const s of [-0.32, 0.32])
        cyl(x + s, 0.16, z + a, 0.28, 0.1, "rubber", {
          rz: QUARTER,
          sides: 14,
        });
    for (const s of [-0.22, 0.22])
      box(x + s, 0.34, z + 0.6, 0.14, 0.07, 0.02, "lamp");
  }
  const paints = ["carWhite", "carRed", "carBlue", "carWhite"];
  [-8.65, -6.05, -4.75, -2.15, -0.85].forEach((x, k) =>
    car(x, 6.4, paints[(k + i) % 4]),
  );
  function truck(x: number, z: number) {
    box(x, 0.82, z, 2.5, 0.95, 0.9, "carWhite");
    box(x, 1.31, z, 2.54, 0.04, 0.94, "galv");
    box(x, 0.3, z, 2.9, 0.14, 0.6, "dark");
    box(x + 1.75, 0.68, z, 0.8, 0.82, 0.9, "accent");
    box(x + 2.16, 0.86, z, 0.04, 0.32, 0.76, "glass");
    wheels(x + 0.4, z, 1.35, 0.4);
    wheels(x - 0.45, z, 0.2, 0.4);
  }
  truck(-6.6, -0.35);
  // A delivery truck crossing the back road.
  moving({ kind: "drive", x: 0, y: 0, z: -7.75, amp: 10.5, period: 24 }, () =>
    truck(0, -7.75),
  );

  // Planting, lamps and fence.
  function tree(x: number, z: number, s: number) {
    cyl(x, 0.3 * s, z, 0.14 * s, 0.6 * s, "trunk");
    ball(x, 0.85 * s, z, 0.95 * s, 0.85 * s, "leaf");
    ball(x + 0.24 * s, 1.1 * s, z - 0.12 * s, 0.62 * s, 0.6 * s, "leafLight");
    ball(x - 0.22 * s, 1.0 * s, z + 0.2 * s, 0.55 * s, 0.55 * s, "leaf");
  }
  for (let x = -11.8, k = 0; x <= 11.8; x += 2.35, k++) {
    tree(x, -9.25, 0.85 + 0.25 * ((k * 7) % 3) * 0.5);
    if (k % 3 !== 1) tree(x + 0.6, 9.3, 0.7 + 0.1 * (k % 2));
  }
  for (let z = -6.6, k = 0; z <= 7; z += 2.7, k++)
    for (const x of [-12.85, 12.85]) tree(x, z, 0.75 + 0.12 * (k % 3));
  for (const at of [-10.3, -1, 5.2, 10.3])
    for (const z of [-6.75, 6.95]) {
      const x = at === 5.2 && z > 0 ? 3.15 : at;
      cyl(x, 0.9, z, 0.07, 1.8, "steel");
      box(x, 1.82, z, 0.34, 0.08, 0.16, "dark");
      box(x, 1.77, z, 0.24, 0.03, 0.12, "lamp");
      cyl(x, 0.05, z, 2.3, 0.004, "pool", { sides: 24 });
    }
  for (const z of [-9.82, 9.82]) {
    for (let x = -13.2; x <= 13.2; x += 1.2)
      box(x, 0.25, z, 0.05, 0.5, 0.05, "steel");
    box(0, 0.46, z, 26.4, 0.04, 0.03, "steel");
  }
  for (const x of [-13.32, 13.32]) {
    for (let z = -9; z <= 9; z += 1.2)
      box(x, 0.25, z, 0.05, 0.5, 0.05, "steel");
    box(x, 0.46, 0, 0.03, 0.04, 19.6, "steel");
  }
  return { parts, labels, size: SITE };
}
