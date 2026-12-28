// Surface textures painted on a canvas at run time, so the offline file needs
// no image assets. Each is near-white and gets tinted by the material colour.
import type { Tex } from "./layout";

// Size of one texture tile in metres.
export const tileSize: Record<Tex, number> = {
  asphalt: 2,
  concrete: 2,
  grass: 3,
  roof: 1.6,
  cladding: 1.2,
  solar: 1,
  louvre: 0.6,
  tile: 1.2,
};

export function paintTexture(c: CanvasRenderingContext2D, kind: Tex, n = 256) {
  // Seeded noise, so every run and both views look the same.
  let seed = kind.length * 7919;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const fill = (style: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = style;
    c.fillRect(x, y, w, h);
  };
  const speckle = (count: number, size: number, strength: number) => {
    for (let k = 0; k < count; k++) {
      const light = rnd() > 0.5;
      fill(
        `rgba(${light ? "255,255,255" : "0,0,0"},${rnd() * strength})`,
        rnd() * n,
        rnd() * n,
        1 + rnd() * size,
        1 + rnd() * size,
      );
    }
  };
  fill("#e8e8e8", 0, 0, n, n);
  if (kind === "asphalt") speckle(5200, 3, 0.32);
  if (kind === "grass") {
    speckle(900, 14, 0.14);
    speckle(4200, 3, 0.28);
  }
  if (kind === "concrete") {
    speckle(2600, 3, 0.12);
    fill("rgba(0,0,0,.2)", 0, 0, n, 3);
    fill("rgba(0,0,0,.2)", 0, 0, 3, n);
  }
  if (kind === "roof") {
    speckle(1200, 3, 0.08);
    for (let x = 0; x < n; x += n / 4) {
      fill("rgba(255,255,255,.95)", x, 0, 4, n);
      fill("rgba(0,0,0,.26)", x + 4, 0, 4, n);
    }
  }
  if (kind === "cladding") {
    for (let x = 0; x < n; x += n / 8) {
      fill("rgba(255,255,255,.9)", x, 0, n / 24, n);
      fill("rgba(0,0,0,.2)", x + n / 16, 0, n / 28, n);
    }
    speckle(500, 2, 0.08);
  }
  if (kind === "tile") {
    speckle(900, 2, 0.06);
    for (let k = 0; k < n; k += n / 2) {
      fill("rgba(0,0,0,.2)", k, 0, 3, n);
      fill("rgba(0,0,0,.2)", 0, k, n, 3);
      fill("rgba(255,255,255,.9)", k + 3, 0, 2, n);
      fill("rgba(255,255,255,.9)", 0, k + 3, n, 2);
    }
  }
  if (kind === "louvre") {
    for (let y = 0; y < n; y += n / 6) {
      fill("rgba(255,255,255,.95)", 0, y, n, n / 18);
      fill("rgba(0,0,0,.45)", 0, y + n / 10, n, n / 20);
    }
  }
  if (kind === "solar") {
    fill("#d2d2d2", 0, 0, n, n);
    const cell = n / 6;
    for (let a = 0; a < 6; a++)
      for (let b = 0; b < 6; b++) {
        const g = 205 + Math.floor(rnd() * 45);
        fill(`rgb(${g},${g},${g})`, a * cell + 2, b * cell + 2, cell - 4, cell - 4);
        fill("rgba(255,255,255,.55)", a * cell + cell / 3, b * cell + 2, 1, cell - 4);
        fill("rgba(255,255,255,.55)", a * cell + (2 * cell) / 3, b * cell + 2, 1, cell - 4);
      }
  }
}
