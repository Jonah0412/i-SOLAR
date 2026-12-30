// Hand drawn SVG charts: thin marks, one axis, a value read out on hover or
// with the arrow keys, and the same figures as a table underneath.
import React, { useEffect, useRef, useState } from "react";
import { useApp } from "./ctx";

export type Series = { name: string; colour: "gen" | "use" | "bat"; values: number[] };
type Props = {
  label: string;
  /** Short names along the bottom. */
  x: string[];
  /** Full names for the read-out and the table. */
  full?: string[];
  series: Series[];
  unit: (v: number) => string;
  height?: number;
  /** Lines only: from this point on the figures are expected, not measured. */
  expectedFrom?: number;
  expectedName?: string;
};

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(Math.max(200, e.contentRect.width)));
    watch.observe(ref.current!);
    return () => watch.disconnect();
  }, []);
  return [ref, width] as const;
}

function ticks(max: number) {
  if (max <= 0) return [0, 1];
  const rough = max / 3;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

const LEFT = 50;
const TOP = 12;
const BOTTOM = 26;

function Frame({ kind, label, x, full = x, series, unit, height = 230, expectedFrom, expectedName }: Props & { kind: "lines" | "columns" }) {
  const { t, num } = useApp();
  const [ref, width] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const marks = ticks(Math.max(...series.flatMap((s) => s.values)));
  const top = marks[marks.length - 1];
  const inner = width - LEFT - 6;
  const tall = height - TOP - BOTTOM;
  const n = x.length;
  const slot = kind === "columns" ? inner / n : inner / Math.max(1, n - 1);
  const px = (i: number) => LEFT + (kind === "columns" ? slot * (i + 0.5) : slot * i);
  const py = (v: number) => TOP + tall - (v / top) * tall;
  // As many names as fit without touching.
  const every = Math.ceil((n * (Math.max(...x.map((s) => s.length)) * 8 + 18)) / inner);
  const bar = Math.max(2, Math.min(18, (slot * 0.72 - 2 * (series.length - 1)) / series.length));

  const column = (cx: number, v: number) => {
    const h = tall - (py(v) - TOP);
    const r = Math.min(4, bar / 2, h);
    return `M${cx} ${TOP + tall}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`;
  };
  const path = (values: number[], from: number, to: number) => values.slice(from, to).map((v, i) => `${i ? "L" : "M"}${px(from + i)} ${py(v)}`).join("");
  const split = expectedFrom === undefined ? n : Math.max(0, Math.min(n, expectedFrom));

  const pick = (clientX: number, box: DOMRect) => {
    const i = Math.round((clientX - box.left - LEFT - (kind === "columns" ? slot / 2 : 0)) / slot);
    setAt(Math.max(0, Math.min(n - 1, i)));
  };
  const key = (e: React.KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n }[e.key];
    if (!move) return;
    e.preventDefault();
    setAt((i) => Math.max(0, Math.min(n - 1, (i ?? 0) + move)));
  };
  const reading = at === null ? "" : `${full[at]}: ${series.map((s) => `${s.name} ${unit(s.values[at])}`).join(", ")}`;

  return (
    <figure className="chart">
      {series.length > 1 && (
        <ul className="legend">
          {series.map((s) => (
            <li key={s.name}>
              <i className={s.colour} />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div className="plot" ref={ref}>
        <svg
          width={width}
          height={height}
          role="group"
          aria-label={label}
          tabIndex={0}
          onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setAt(null)}
          onBlur={() => setAt(null)}
          onKeyDown={key}
        >
          {marks.map((v) => (
            <g key={v} className="grid">
              <line x1={LEFT} x2={width - 6} y1={py(v)} y2={py(v)} />
              <text x={LEFT - 8} y={py(v) + 4} textAnchor="end">
                {num(v, v % 1 ? 1 : 0)}
              </text>
            </g>
          ))}
          {x.map((name, i) =>
            i % every === 0 ? (
              <text key={i} className="name" x={px(i)} y={height - 6} textAnchor={kind === "lines" && i === 0 ? "start" : "middle"}>
                {name}
              </text>
            ) : null,
          )}
          {at !== null && (kind === "lines" ? <line className="cross" x1={px(at)} x2={px(at)} y1={TOP} y2={TOP + tall} /> : <rect className="band" x={LEFT + slot * at} y={TOP} width={slot} height={tall} />)}
          {kind === "columns" &&
            series.map((s, k) =>
              s.values.map((v, i) => (v > 0 ? <path key={`${k}-${i}`} className={`col ${s.colour}`} d={column(px(i) - (series.length * bar + 2 * (series.length - 1)) / 2 + k * (bar + 2), v)} /> : null)),
            )}
          {kind === "lines" &&
            series.map((s, k) => (
              <g key={k} className={`line ${s.colour}`}>
                {k === 0 && split > 1 && <path className="area" d={`${path(s.values, 0, split)}L${px(split - 1)} ${TOP + tall}L${px(0)} ${TOP + tall}Z`} />}
                <path className="stroke" d={path(s.values, 0, split)} />
                {split < n && <path className="stroke expected" d={path(s.values, Math.max(0, split - 1), n)} />}
                {at !== null && <circle cx={px(at)} cy={py(s.values[at])} r="4.5" />}
              </g>
            ))}
        </svg>
        {at !== null && (
          <div className="tip" style={{ left: `clamp(0px, ${px(at) - 80}px, calc(100% - 170px))` }}>
            <b>{full[at]}</b>
            {series.map((s) => (
              <span key={s.name}>
                <i className={s.colour} />
                {s.name} <strong>{unit(s.values[at])}</strong>
              </span>
            ))}
            {at >= split && expectedName && <em>{expectedName}</em>}
          </div>
        )}
        <p className="sr" aria-live="polite">
          {reading}
        </p>
      </div>
      {split < n && expectedName && <p className="hint">{t("ch.dashed")}</p>}
      <details className="table">
        <summary>{t("ch.table")}</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">{t("ch.when")}</th>
                {series.map((s) => (
                  <th key={s.name} scope="col">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {full.map((name, i) => (
                <tr key={i}>
                  <th scope="row">
                    {name}
                    {i >= split && expectedName ? ` (${expectedName})` : ""}
                  </th>
                  {series.map((s) => (
                    <td key={s.name}>{unit(s.values[i])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

export const Lines = (props: Props) => <Frame kind="lines" {...props} />;
export const Columns = (props: Props) => <Frame kind="columns" {...props} />;
