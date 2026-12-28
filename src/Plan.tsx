// Top-down drawing of the same layout the 3D scene uses: parts are painted from
// the ground up, each casting a short shadow in proportion to its height.
import { useMemo } from "react";
import { layout, materials, SITE, type Part, type Tex } from "./layout";
import { interior, ROOM, type Room } from "./interior";
import type { View } from "./models";
import { paintTexture, tileSize } from "./textures";
import { sky, type Scene } from "./motion";

// The part of the drawing on show: the whole floor, or one department's room.
export function planBox(view: View, room?: Room) {
  if (room) return { x: room.x, z: room.z, w: room.w + 1.6, h: room.d + 1.6 };
  const size = view === "inside" ? ROOM : SITE;
  return { x: 0, z: 0, w: size.w + 0.8, h: size.d + 0.8 };
}

let tiles: Partial<Record<Tex, string>> = {};
function tile(kind: Tex) {
  if (!tiles[kind]) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.scale(0.5, 0.5);
    paintTexture(g, kind);
    tiles[kind] = c.toDataURL();
  }
  return tiles[kind]!;
}

// Footprint seen from above, as a circle or a rectangle.
function footprint(p: Part) {
  const lyingX = !!p.rz && Math.abs(p.rz) > 1,
    lyingZ = !!p.rx && Math.abs(p.rx) > 1;
  if (p.shape !== "box" && !lyingX && !lyingZ)
    return { r: Math.max(p.w, p.d) / 2 };
  if (lyingX) return { w: p.h, d: p.d };
  if (lyingZ) return { w: p.w, d: p.h };
  return { w: p.w, d: p.d };
}
const height = (p: Part) =>
  (p.rx && Math.abs(p.rx) > 1) || (p.rz && Math.abs(p.rz) > 1) ? p.w : p.h;

const beacon: Record<string, string> = {
  ledGreen: "Normal",
  ledAmber: "Warning",
  ledRed: "Critical",
};

export default function Plan({
  i,
  view,
  selected,
  choose,
  state,
  moving,
  room,
}: {
  i: number;
  view: View;
  selected: number;
  choose: (slot: number) => void;
  state: Scene;
  moving: boolean;
  room?: Room;
}) {
  const { parts, labels } = useMemo(
      () => (view === "inside" ? interior(i) : layout(i)),
      [i, view],
    ),
    planView = planBox(view, room),
    mats = materials(i),
    ordered = useMemo(
      () => [...parts].sort((a, b) => a.y + height(a) / 2 - b.y - height(b) / 2),
      [parts],
    ),
    used = [...new Set(Object.values(mats).filter((m) => m.tex))],
    { night, dir } = sky(state.t),
    // Shadows fall the way the sun is pointing.
    cast = [dir[0] / -dir[1], dir[2] / -dir[1]],
    lamps = parts.filter(
      (p) => p.mat === "pool" || (p.mat === "lamp" && p.j >= 0),
    );
  // CSS for a part that moves, matching the 3D poses seen from above.
  function motion(p: Part) {
    const m = p.move;
    if (!m || m.kind === "level" || (m.axis && m.axis !== "y")) return {};
    if (p.j >= 0 && !state.running[p.j]) return {};
    const period = m.period || 1,
      // Back-and-forth moves take half a cycle each way.
      there = ["slide", "walk", "sway"].includes(m.kind),
      seconds = there ? period / 2 : period;
    return {
      className: "mv mv-" + m.kind + (moving ? "" : " still"),
      style: {
        transformOrigin: `${m.x}px ${m.kind === "puff" ? p.z : m.z}px`,
        animationDuration: seconds + "s",
        animationDelay: -(m.phase || 0) * period + "s",
        "--amp":
          m.kind === "sway"
            ? ((m.amp || 0) * 180) / Math.PI + "deg"
            : (m.amp || 0) + "px",
      } as React.CSSProperties,
    };
  }
  // The charge strips grow from one end with the battery's level.
  function level(p: Part) {
    const m = p.move;
    if (m?.kind !== "level" || m.axis !== "x") return undefined;
    return `translate(${m.x} 0) scale(${Math.max(0.02, state.soc / 100)} 1) translate(${-m.x} 0)`;
  }
  function shape(p: Part, fill: string, props: object = {}) {
    const f = footprint(p);
    return f.r != null ? (
      <circle cx={p.x} cy={p.z} r={f.r} fill={fill} {...props} />
    ) : (
      <rect
        x={p.x - f.w! / 2}
        y={p.z - f.d! / 2}
        width={f.w}
        height={f.d}
        fill={fill}
        transform={
          p.ry
            ? `rotate(${(-p.ry * 180) / Math.PI} ${p.x} ${p.z})`
            : undefined
        }
        {...props}
      />
    );
  }
  return (
    <svg
      className="plan"
      viewBox={`${planView.x - planView.w / 2} ${planView.z - planView.h / 2} ${planView.w} ${planView.h}`}
      role="img"
      aria-label={
        view === "inside"
          ? "Factory interior seen from above"
          : "Site plan seen from above"
      }
    >
      <defs>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="#ffe3a1" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
        {used.map((m) => {
          const s = tileSize[m.tex!];
          return (
            <pattern
              key={m.tex! + m.color}
              id={"p-" + m.tex + m.color.slice(1)}
              patternUnits="userSpaceOnUse"
              width={s}
              height={s}
            >
              <image href={tile(m.tex!)} width={s} height={s} />
              {/* Tint the near-white tile with the material colour. */}
              <rect
                width={s}
                height={s}
                fill={m.color}
                style={{ mixBlendMode: "multiply" }}
              />
            </pattern>
          );
        })}
      </defs>
      {ordered.map((p, k) => {
        const m = mats[p.mat],
          drop = Math.min(0.55, Math.max(0, height(p) - 0.1) * 0.3),
          on = p.j >= 0 && p.j === selected,
          lamp = beacon[p.mat];
        // A handler's tower shows only the lamp that matches its status.
        if (p.mat === "pool") return null;
        if (lamp && p.j >= 8 && p.j !== 11 && state.status[p.j] !== lamp)
          return null;
        if (p.mat === "steam" && !state.running[p.j]) return null;
        return (
          <g
            key={k}
            onClick={p.j >= 0 ? () => choose(p.j) : undefined}
            className={p.j >= 0 ? "asset" : undefined}
          >
            <g {...motion(p)}>
              {drop > 0.03 &&
                p.mat !== "base" &&
                p.mat !== "steam" &&
                shape(p, "#06101c", {
                  transform: `translate(${drop * cast[0]} ${drop * cast[1]})`,
                  opacity: 0.12 + 0.2 * (1 - night),
                })}
              <g transform={level(p)}>
                {shape(
                  p,
                  m.tex ? `url(#p-${m.tex}${m.color.slice(1)})` : m.color,
                  m.alpha ? { opacity: m.alpha } : {},
                )}
              </g>
              {on && shape(p, "#44d7ff", { opacity: 0.28 })}
            </g>
          </g>
        );
      })}
      {night > 0 && (
        <g className="after-dark">
          <rect
            x={-60}
            y={-60}
            width={120}
            height={120}
            fill="#101a4a"
            opacity={0.55 * night}
          />
          {lamps.map((p, k) => (
            <ellipse
              key={k}
              cx={p.x}
              cy={p.z}
              rx={p.mat === "pool" ? 1.4 : Math.max(0.5, p.w / 2 + 0.3)}
              ry={p.mat === "pool" ? 1.4 : Math.max(0.5, p.d / 2 + 0.3)}
              fill="url(#lamp-glow)"
              opacity={night}
            />
          ))}
        </g>
      )}
      {labels.map((l) => (
        <text key={l.text} x={l.x} y={l.z} className="plan-label">
          {l.text}
        </text>
      ))}
      {room && (
        <rect
          className="plan-room"
          x={room.x - room.w / 2}
          y={room.z - room.d / 2}
          width={room.w}
          height={room.d}
          rx=".25"
        />
      )}
      <g
        className="plan-scale"
        display={room ? "none" : undefined}
        // Inside, the bottom centre is open floor on every site.
        transform={`translate(${view === "inside" ? -16.2 : 0.9 - planView.w / 2} ${planView.h / 2 - 0.65})`}
      >
        <rect x="-.25" y="-.75" width="5.7" height="1.1" rx=".15" />
        <path d="M0 0H5M0 -.18V.18M5 -.18V.18" />
        <text x="2.5" y="-.22">
          5 m
        </text>
      </g>
    </svg>
  );
}
