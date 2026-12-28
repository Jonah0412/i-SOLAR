import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Engine,
  Scene,
  ArcRotateCamera,
  Vector3,
  Matrix,
  Camera,
  Color4,
  HemisphericLight,
  DirectionalLight,
  ImportMeshAsync,
  TransformNode,
  Color3,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import {
  Box,
  Maximize,
  Minimize,
  RotateCcw,
  Plus,
  Minus,
  Layers,
  Play,
  Pause,
  Wind,
} from "lucide-react";
import { models, type Point, type View } from "./models";
import { factory } from "./factory";
import Plan, { planBox } from "./Plan";
import { rooms } from "./interior";
import { departments } from "./departments";
import { deptStats } from "./Departments";
import {
  machines,
  reading,
  temp,
  colors,
  battery,
  clock,
  date,
  f,
} from "./data";
import { power } from "./tariff";
import { sceneAt, sky } from "./motion";
type Props = {
  i: number;
  t: number;
  id: number;
  choose: (id: number) => void;
  // The department being looked at, and how to change it.
  dept: number | null;
  pick: (d: number | null) => void;
  start?: View;
  /** The replayed moment, or null when the plant is live. */
  onTime?: (at: number | null) => void;
};
export default function Twin({
  i,
  t,
  id,
  choose,
  dept,
  pick,
  start = "outside",
  onTime,
}: Props) {
  const [flat, F] = useState(false),
    [error, E] = useState(""),
    [big, B] = useState(false),
    [flow, G] = useState(false),
    [coords, C] = useState<(number[] | null)[]>([]),
    [wanted, V] = useState<View>(dept === null ? start : "inside"),
    [tags, H] = useState<number[][]>([]),
    [size, Z] = useState([0, 0]),
    // The moment shown: null follows the live simulation.
    [at, A] = useState<number | null>(null),
    [playing, P] = useState(false),
    [moving, M] = useState(
      () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  // The page around the plant shows the same moment.
  useEffect(() => {
    onTime?.(at);
    return () => onTime?.(null);
  }, [at]);
  const stage = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    control = useRef<(cmd: string, n?: number) => void>(() => {}),
    model = models[i],
    // An external model has no separate interior.
    view: View = model.url ? "outside" : wanted,
    place = (a: (typeof model.assets)[number]) =>
      view === "inside" ? a.inside : a.position,
    selected = model.assets.find((a) => a.sensor === id && place(a)),
    vt = at ?? t;
  const svg = flat || !!error,
    state = useMemo(() => sceneAt(model, vt), [model, vt]),
    night = sky(vt).night,
    // What the render loop reads, so the scene is not rebuilt every tick.
    live = useRef({ state, moving, focus: -1 });
  live.current.state = state;
  live.current.moving = moving;
  useEffect(() => {
    A(null);
    P(false);
  }, [i]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => A((v) => (v ?? t) + 600), 160);
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    if (playing && at !== null && at >= t) {
      P(false);
      A(null);
    }
  }, [at, t, playing]);
  useEffect(() => E(""), [i]);
  useEffect(() => {
    if (dept !== null) V("inside");
  }, [dept]);
  // Selecting an asset that only exists in the other view switches to it.
  useEffect(() => {
    const a = model.assets.find((a) => a.sensor === id);
    if (a && !model.url && !place(a))
      V(view === "inside" ? "outside" : "inside");
  }, [id]);
  useEffect(() => {
    const el = stage.current!,
      watch = new ResizeObserver(() => Z([el.clientWidth, el.clientHeight]));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") B(false);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    if (svg) return;
    const el = canvas.current!;
    let engine: Engine;
    try {
      if (!Engine.isSupported()) throw Error();
      engine = new Engine(el, true, { stencil: false });
    } catch {
      E("WebGL unavailable");
      return;
    }
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0, 0, 0, 0);
    scene.useRightHandedSystem = true;
    const v = (p: Point) => Vector3.FromArray(p);
    const home = model.views[view];
    const cam = new ArcRotateCamera(
      "Site",
      home.alpha,
      home.beta,
      home.span * 2,
      v(home.center),
      scene,
    );
    cam.mode = Camera.ORTHOGRAPHIC_CAMERA;
    const dome = new HemisphericLight("sky", new Vector3(-0.2, 1, 0.15), scene);
    dome.groundColor = new Color3(0.34, 0.37, 0.43);
    dome.specular = Color3.Black();
    const sun = new DirectionalLight("sun", new Vector3(0, -1, 0), scene);
    scene.imageProcessingConfiguration.contrast = 1.14;
    scene.imageProcessingConfiguration.exposure = 1.04;
    let zoom = 1,
      frame = 0,
      dead = false,
      anim = 0,
      ready = !model.url,
      site: ReturnType<typeof factory> | null = null,
      seconds = 0,
      last = performance.now(),
      onscreen = true;
    live.current.focus = -1;
    const noon = new Color3(1, 0.93, 0.82),
      dusk = new Color3(1, 0.62, 0.36),
      moon = new Color3(0.5, 0.62, 1);
    // Sun, sky and lamp colours for the moment being shown.
    function light() {
      const { state, focus } = live.current,
        s = sky(state.t);
      sun.direction = Vector3.FromArray(s.dir).normalize();
      sun.position = sun.direction.scale(-45);
      sun.intensity = 0.22 + 0.7 * s.day;
      sun.diffuse = Color3.Lerp(moon, Color3.Lerp(noon, dusk, s.warm), s.day);
      dome.intensity = 0.42 + 0.24 * s.day;
      dome.diffuse = Color3.Lerp(
        new Color3(0.42, 0.52, 0.9),
        new Color3(0.84, 0.9, 1),
        s.day,
      );
      site?.paint(state, s.night, focus);
    }
    function draw() {
      frame = 0;
      if (dead) return;
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      const size = Math.max(home.span, (home.span * 0.64 * w) / h) / zoom / 2;
      cam.orthoLeft = -size;
      cam.orthoRight = size;
      cam.orthoTop = (size * h) / w;
      cam.orthoBottom = -cam.orthoTop;
      light();
      site?.animate(seconds, live.current.state);
      scene.render();
      C(
        model.assets.map((a) => {
          const at = place(a);
          if (!at) return null;
          const p = Vector3.Project(
            v(at),
            Matrix.Identity(),
            scene.getTransformMatrix(),
            cam.viewport.toGlobal(w, h),
          );
          return [(p.x * 100) / w, (p.y * 100) / h];
        }),
      );
      H(
        view === "inside" && !model.url
          ? rooms(i).map((r) => {
              const p = Vector3.Project(
                new Vector3(r.x, 0.9, r.z),
                Matrix.Identity(),
                scene.getTransformMatrix(),
                cam.viewport.toGlobal(w, h),
              );
              return [(p.x * 100) / w, (p.y * 100) / h];
            })
          : [],
      );
      if (ready && !scene.isReady()) request();
    }
    function request() {
      if (!frame && !dead) frame = requestAnimationFrame(draw);
    }
    if (!model.url) site = factory(scene, i, sun, view);
    else
      ImportMeshAsync(model.url, scene)
        .then((result) => {
          if (dead) return;
          const root = new TransformNode("metres", scene);
          root.scaling.setAll(model.scale);
          for (const m of result.meshes) {
            if (!m.parent) m.parent = root;
            for (let n: any = m; n; n = n.parent) {
              const a = model.assets.find((a) => a.node === n.name);
              if (a) {
                m.metadata = { sensor: a.sensor };
                break;
              }
            }
          }
          for (const m of result.meshes)
            m.showBoundingBox =
              live.current.focus >= 0 &&
              m.metadata?.sensor === live.current.focus;
          ready = true;
          request();
        })
        .catch(() => {
          if (!dead) E("Model unavailable");
        });
    const resize = new ResizeObserver(() => {
      engine.setHardwareScalingLevel(1 / Math.min(1.5, devicePixelRatio));
      engine.resize();
      request();
    });
    resize.observe(el);
    // Animate at most 30 times a second, and only while it can be seen.
    const watch = new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting;
    });
    watch.observe(el);
    engine.runRenderLoop(() => {
      const now = performance.now();
      if (!site || !live.current.moving || !onscreen || document.hidden) {
        last = now;
        return;
      }
      if (now - last < 32) return;
      seconds += Math.min(0.1, (now - last) / 1000);
      last = now;
      site.animate(seconds, live.current.state);
      el.dataset.seconds = seconds.toFixed(1);
      scene.render();
    });
    const clamp = (z: number) => Math.min(4, Math.max(0.65, z));
    control.current = (cmd, n = -1) => {
      cancelAnimationFrame(anim);
      if (cmd === "reset") {
        cam.alpha = home.alpha;
        cam.beta = home.beta;
        zoom = 1;
        cam.target = v(home.center);
        live.current.focus = -1;
      }
      if (cmd === "orbit") {
        cam.alpha += n;
        request();
      }
      if (cmd === "zoom") zoom = clamp(zoom * n);
      if (cmd === "focus" || cmd === "reset" || cmd === "room") {
        const room = cmd === "room" && view === "inside" ? rooms(i)[n] : undefined,
          focus = (live.current.focus = cmd === "room" ? -1 : n);
        if (model.url)
          for (const m of scene.meshes)
            m.showBoundingBox = focus >= 0 && m.metadata?.sensor === focus;
        const a = model.assets.find((a) => a.sensor === focus),
          at = a && place(a),
          to = at
            ? v(at)
            : room
              ? new Vector3(room.x, 0.6, room.z)
              : v(home.center),
          // Close enough for the room to fill most of the view.
          near = room
            ? Math.max(1, Math.min(3, home.span / Math.max(room.w * 1.35, room.d * 1.6)))
            : at
              ? 1.68
              : 1,
          from = cam.target.clone(),
          z = zoom,
          start = performance.now();
        function step() {
          const p = matchMedia("(prefers-reduced-motion: reduce)").matches
              ? 1
              : Math.min(1, (performance.now() - start) / 340),
            q = 1 - (1 - p) ** 3;
          cam.target = Vector3.Lerp(from, to, q);
          zoom = z + (near - z) * q;
          request();
          if (p < 1) anim = requestAnimationFrame(step);
        }
        step();
      }
      request();
    };
    let x = 0,
      y = 0,
      moved = 0,
      pan = false;
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      x = e.clientX;
      y = e.clientY;
      moved = 0;
      pan = e.shiftKey || e.button !== 0;
      cancelAnimationFrame(anim);
    };
    el.onpointermove = (e) => {
      if (!el.hasPointerCapture(e.pointerId)) return;
      const dx = e.clientX - x,
        dy = e.clientY - y;
      x += dx;
      y += dy;
      moved += Math.abs(dx) + Math.abs(dy);
      if (pan) {
        const a = cam.alpha;
        cam.target.addInPlace(
          new Vector3(
            -dx * Math.sin(a) + dy * Math.cos(a),
            0,
            dx * Math.cos(a) + dy * Math.sin(a),
          ).scale((2 * cam.orthoRight!) / el.clientWidth),
        );
      } else {
        cam.alpha += dx * 0.008;
        cam.beta = Math.max(0.07, Math.min(1.49, cam.beta - dy * 0.008));
      }
      request();
    };
    el.onpointerup = (e) => {
      if (moved < 6) {
        const hit = scene.pick(e.offsetX, e.offsetY);
        const n = hit.pickedMesh?.metadata?.sensor;
        if (n != null) choose(n);
      }
    };
    el.oncontextmenu = (e) => e.preventDefault();
    el.onwheel = (e) => {
      if (document.documentElement.classList.contains("embed")) return;
      e.preventDefault();
      control.current("zoom", Math.exp(-e.deltaY * 0.001));
    };
    request();
    return () => {
      dead = true;
      engine.stopRenderLoop();
      watch.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(anim);
      el.onpointerdown =
        el.onpointermove =
        el.onpointerup =
        el.onwheel =
        el.oncontextmenu =
          null;
      scene.dispose();
      engine.dispose();
    };
  }, [i, svg, view]);
  useEffect(() => {
    if (svg) return;
    if (selected) control.current("focus", id);
    else control.current("room", dept ?? -1);
  }, [id, i, svg, view, dept]);
  // Redraw when the moment shown changes, or motion is switched off.
  useEffect(() => {
    if (!svg) control.current("refresh");
  }, [vt, moving]);
  // The plan is scaled to fit the stage without distortion; markers follow it.
  const [w, h] = size,
    room =
      view === "inside" && dept !== null && !model.url
        ? rooms(i)[dept]
        : undefined,
    plan = planBox(view, room),
    scale = Math.min(w / plan.w, h / plan.h);
  const pos: (number[] | null)[] = !svg
    ? coords
    : model.url
      ? model.assets.map((a) => {
          const p = a.position,
            { center, span } = model.views.outside;
          return p
            ? [
                50 + (100 * (p[0] - center[0])) / span,
                50 + (140 * (p[2] - center[2])) / span,
              ]
            : null;
        })
      : w && h
        ? model.assets.map((a) => {
            const p = place(a);
            return p
              ? [
                  50 + (100 * (p[0] - plan.x) * scale) / w,
                  50 + (100 * (p[2] - plan.z) * scale) / h,
                ]
              : null;
          })
        : [];
  // Where each department's name sits, in either drawing.
  const names = !svg
    ? tags
    : view === "inside" && w && h
      ? rooms(i).map((r) => [
          50 + (100 * (r.x - plan.x) * scale) / w,
          50 + (100 * (r.z - plan.z) * scale) / h,
        ])
      : [];
  const groups = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7],
  ];
  // Flow starts at the solar meter, or at the battery while it discharges.
  const discharging = battery(machines[model.assets[11].sensor], vt).kw < 0,
    source = discharging ? 11 : 7,
    from = pos[source],
    inside = view === "inside" && !model.url,
    open = inside && dept !== null ? departments[dept].slots : null,
    labelled = open ? (open.length > 3 ? [] : open) : inside ? [] : [0, 3, 4, 7, 11],
    below = inside ? [10] : [0, 11];
  return (
    <section className={"twin " + (big ? "expanded" : "")}>
      <header>
        <Box />
        <span className="title">Semiconductor plant</span>
        <span className="fill" />
        {!model.url && (
          <div className="tabs" role="group" aria-label="Site view">
            {(["outside", "inside"] as View[]).map((s) => (
              <button
                key={s}
                className={view === s ? "on" : ""}
                aria-pressed={view === s}
                onClick={() => {
                  if (s !== view) choose(-1);
                  if (s === "outside") pick(null);
                  V(s);
                }}
              >
                {s === "inside" ? "Inside" : "Outside"}
              </button>
            ))}
          </div>
        )}
        <div className="tabs">
          {["3D", "2D", "Flow"].map((s, k) => (
            <button
              key={s}
              className={flow ? (k === 2 ? "on" : "") : +svg === k ? "on" : ""}
              onClick={() => {
                G(k === 2);
                if (k !== 2) {
                  F(k === 1);
                  E("");
                }
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <button title={big ? "Collapse" : "Expand"} onClick={() => B(!big)}>
          {big ? <Minimize /> : <Maximize />}
        </button>
      </header>
      <div className="readout">
        <span className={at === null ? "when" : "when replaying"}>
          <i />
          {at === null ? "Live" : "Replay"}{" "}
          {new Date(date(vt)).toLocaleDateString("en-GB", {
            weekday: "short",
            timeZone: "UTC",
          })}{" "}
          {clock(vt).slice(0, 5)}
        </span>
        {(() => {
          const now = power(i, vt),
            pv = machines[model.assets[7].sensor],
            store = battery(machines[model.assets[11].sensor], vt);
          return [
            ["Load", f(now.load, 0) + " kW"],
            ["Solar", f(reading(pv, vt), 0) + " kW"],
            ["From grid", f(now.net, 0) + " kW"],
            ["ESS", f(store.soc, 0) + "%"],
          ].map(([name, value]) => (
            <span key={name}>
              <small>{name}</small> <b>{value}</b>
            </span>
          ));
        })()}
      </div>
      <div
        className={
          "stage " + (svg ? "flat" : "") + (night > 0.5 ? " night" : "")
        }
        ref={stage}
      >
        {!svg ? (
          <canvas
            ref={canvas}
            aria-label="Orbit by dragging, Shift drag to pan"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Home") {
                choose(-1);
                pick(null);
                control.current("reset");
              }
              if (e.key === "ArrowLeft" || e.key === "ArrowRight")
                control.current("orbit", e.key === "ArrowLeft" ? -0.2 : 0.2);
              if (["+", "-"].includes(e.key))
                control.current("zoom", e.key === "+" ? 1.2 : 0.83);
            }}
          />
        ) : !model.url ? (
          <Plan
            i={i}
            view={view}
            selected={model.assets.findIndex((a) => a.sensor === id)}
            choose={(slot) => choose(model.assets[slot].sensor)}
            state={state}
            moving={moving}
            room={room}
          />
        ) : (
          <svg
            className="overlay"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {groups.map((g, k) => {
              const xs = g.flatMap((j) => (pos[j] ? [pos[j]![0]] : [])),
                ys = g.flatMap((j) => (pos[j] ? [pos[j]![1]] : []));
              return (
                <rect
                  key={k}
                  x={Math.min(...xs) - 7}
                  y={Math.min(...ys) - 9}
                  width={Math.max(...xs) - Math.min(...xs) + 14}
                  height={Math.max(...ys) - Math.min(...ys) + 18}
                  rx="1"
                  stroke="#5580a2"
                  strokeWidth=".35"
                  fill="#243e58"
                />
              );
            })}
          </svg>
        )}
        {flow && from && (
          <svg
            className="overlay flow"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {pos.map((to, k) => {
              // Supply assets are not destinations, except a charging battery.
              if (!to || k === source || k === 7) return null;
              const [sx, sy] = from,
                [x, y] = to,
                lift = 4 + Math.hypot(x - sx, y - sy) * 0.18,
                path = `M${sx} ${sy} Q${(sx + x) / 2} ${(sy + y) / 2 - lift} ${x} ${y}`;
              return (
                <g key={k}>
                  <path d={path} />
                  <path d={path} />
                </g>
              );
            })}
          </svg>
        )}
        {pos.map((point, j) => {
          if (!point) return null;
          const [x, y] = point,
            a = model.assets[j],
            m = machines[a.sensor],
            status = state.status[j],
            active = id === m.id;
          if (
            (selected && !active && !flow && !svg) ||
            // Inside, show one department's machines, or else only problems.
            (inside && !active && !flow && (open ? !open.includes(j) : status === "Normal"))
          )
            return null;
          const label =
              active ||
              (!selected &&
                (labelled.includes(j) || (!!open && status !== "Normal"))),
            down = below.includes(j);
          return (
            <button
              key={view + j}
              data-status={status}
              title={a.equipmentId + " · " + m.name + " · " + status}
              className={
                "pin s-" +
                status +
                (down ? " down" : "") +
                (active ? " active" : "")
              }
              style={{ left: x + "%", top: y + "%", color: colors[status] }}
              onClick={() => {
                choose(m.id);
                B(false);
              }}
            >
              <i>
                <strong>
                  {status === "Offline"
                    ? "–"
                    : status === "Normal"
                      ? ""
                      : "!"}
                </strong>
              </i>
              {label && (
                <span style={{ marginLeft: svg ? (x < 50 ? -12 : 12) : 0 }}>
                  {m.name}
                  <b>
                    {f(reading(m, vt))} kW{" "}
                    <small>
                      {m.battery ? f(battery(m, vt).soc, 0) + "%" : temp(m, vt)}
                    </small>
                  </b>
                  <em>{status}</em>
                </span>
              )}
            </button>
          );
        })}
        {inside &&
          dept === null &&
          !selected &&
          !flow &&
          names.map(([x, y], d) => {
            const stats = deptStats(i, d, vt);
            return (
              <button
                key={d}
                className="roomtag"
                style={{ left: x + "%", top: y + "%" }}
                title={departments[d].name}
                onClick={() => {
                  choose(-1);
                  pick(d);
                }}
              >
                <i className="num">{departments[d].step || "+"}</i>
                <span>
                  {departments[d].short}
                  <b>
                    {stats.users.length ? f(stats.kw) + " kW" : "Solar, ESS"}
                  </b>
                </span>
              </button>
            );
          })}
        <small className="hint">
          {error ||
            (flow
              ? discharging
                ? "Conceptual ESS discharge"
                : "Conceptual solar distribution"
              : svg
                ? view === "inside"
                  ? "Interior, top view"
                  : "Site plan, top view"
                : "Drag to orbit · Shift + drag to pan")}
        </small>
        {!svg && (
          <div className="tools">
            {[<Plus />, <Minus />, <RotateCcw />].map((icon, k) => (
              <button
                key={k}
                title={["Zoom in", "Zoom out", "Reset view"][k]}
                onClick={() => {
                  if (k === 2) {
                    choose(-1);
                    pick(null);
                  }
                  control.current(k === 2 ? "reset" : "zoom", k ? 0.82 : 1.22);
                }}
              >
                {icon}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="replay">
        <button
          title={playing ? "Pause replay" : "Play the last 24 hours"}
          aria-label={playing ? "Pause replay" : "Play the last 24 hours"}
          onClick={() => {
            if (!playing && at === null) A(t - 86400);
            P(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <input
          type="range"
          min={t - 86400}
          max={t}
          step={300}
          value={vt}
          aria-label="Time shown"
          aria-valuetext={date(vt) + " " + clock(vt).slice(0, 5)}
          onChange={(e) => {
            const v = +e.target.value;
            P(false);
            A(v > t - 300 ? null : v);
          }}
        />
        <button
          className="outline"
          disabled={at === null}
          onClick={() => {
            P(false);
            A(null);
          }}
        >
          Back to live
        </button>
        <button
          className={"motion" + (moving ? " on" : "")}
          aria-pressed={moving}
          title={moving ? "Stop animation" : "Animate equipment"}
          aria-label="Animate equipment"
          onClick={() => M(!moving)}
        >
          <Wind />
        </button>
      </div>
    </section>
  );
}
