// The drawing at the foot of every page: a Negeri Sembilan street with solar on
// its roofs, under the sun by day and the moon by night. It is decoration, so a
// screen reader skips it; it moves only while on screen, can be held still, and
// does not move at all for people who ask for less motion.
import React, { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useSite } from "./i18n";

const cloud = "M0 40C0 24 18 16 32 22C36 4 66 -4 80 14C96 4 120 12 118 30C134 26 148 34 146 40Z";

/** A palm: the trunk stands on (x, 336), the fronds sway from its top. */
function Palm({ x, height, late = 0 }: { x: number; height: number; late?: number }) {
  const top = 336 - height;
  return (
    <g>
      <path className="fs-trunk" d={`M${x - 4} 336C${x - 2} ${336 - height / 2} ${x + 6} ${top + 26} ${x + 9} ${top}L${x + 16} ${top + 2}C${x + 13} ${top + 34} ${x + 6} ${336 - height / 2} ${x + 7} 336Z`} />
      <g className="fs-fronds" style={{ transformOrigin: `${x + 12}px ${top}px`, animationDelay: `${-late}s` }}>
        <path className="fs-leaf" d={`M${x + 12} ${top}c-20 -22 -46 -18 -60 2c22 -8 40 -6 60 -2z`} />
        <path className="fs-leaf" d={`M${x + 12} ${top}c-12 -34 -36 -44 -54 -34c22 2 40 16 54 34z`} />
        <path className="fs-leaf" d={`M${x + 12} ${top}c4 -34 24 -48 46 -42c-22 8 -36 22 -46 42z`} />
        <path className="fs-leaf" d={`M${x + 12} ${top}c22 -20 48 -14 60 8c-22 -10 -40 -10 -60 -8z`} />
        <path className="fs-leaf" d={`M${x + 12} ${top}c-22 0 -36 16 -36 34c10 -18 22 -28 36 -34z`} />
        <path className="fs-leaf" d={`M${x + 12} ${top}c22 2 34 18 34 36c-10 -18 -20 -30 -34 -36z`} />
      </g>
    </g>
  );
}

/** A row of panels lying along a roof from one point to another. */
function Panels({ from, to, count }: { from: [number, number]; to: [number, number]; count: number }) {
  const dx = (to[0] - from[0]) / count;
  const dy = (to[1] - from[1]) / count;
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const x = from[0] + dx * i;
        const y = from[1] + dy * i;
        return <path key={i} className="fs-panel" style={{ animationDelay: `${i * 0.25}s` }} d={`M${x} ${y - 10}l${dx - 3} ${dy}v10l${3 - dx} ${-dy}z`} />;
      })}
    </g>
  );
}

const windows = (list: [number, number, number, number][]) => list.map(([x, y, w, h]) => <rect key={`${x}.${y}`} className="fs-window" x={x} y={y} width={w} height={h} rx="2" />);

export default function Scene() {
  const { t } = useSite();
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [still, setStill] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { rootMargin: "80px" });
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={`foot-scene${seen ? " seen" : ""}${still ? " still" : ""}`}>
      <svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <g className="fs-night fs-stars">
          {[[90, 60], [230, 120], [360, 40], [520, 100], [700, 46], [830, 128], [980, 36], [1080, 96], [1330, 54], [1400, 130], [170, 178], [610, 160]].map(([x, y], i) => (
            <circle key={x} cx={x} cy={y} r={i % 3 ? 1.6 : 2.6} style={{ animationDelay: `${i * 0.4}s` }} />
          ))}
        </g>
        <g className="fs-rise">
          <g className="fs-day">
            <circle className="fs-sun" cx="1180" cy="112" r="40" />
            <path className="fs-rays" d="M1180 48v-20M1180 176v20M1116 112h-20M1244 112h20M1135 67l-14 -14M1225 157l14 14M1225 67l14 -14M1135 157l-14 14" />
          </g>
          <path className="fs-night fs-moon" d="M1196 74a40 40 0 1 0 24 68a34 34 0 0 1 -24 -68z" />
        </g>
        <g transform="translate(150 70)"><path className="fs-cloud" d={cloud} /></g>
        <g transform="translate(640 34) scale(0.8)"><path className="fs-cloud fs-slow" d={cloud} /></g>
        <g transform="translate(1250 176) scale(0.7)"><path className="fs-cloud" d={cloud} /></g>

        <path className="fs-far" d="M0 292C160 190 300 222 420 268C560 170 720 168 868 258C1010 182 1170 178 1292 248C1350 222 1400 216 1440 232V420H0Z" />
        <path className="fs-near" d="M0 318C120 262 250 278 350 310C520 252 650 292 770 316C940 262 1100 284 1196 312C1300 272 1390 286 1440 296V420H0Z" />
        <path className="fs-grass" d="M0 336C360 326 900 344 1440 330V420H0Z" />

        <Palm x={62} height={126} />

        {/* Shophouses */}
        <path className="fs-wall" d="M150 236h180v100H150z" />
        <path className="fs-roof-dark" d="M144 236h192v-12H144z" />
        <Panels from={[152, 222]} to={[328, 222]} count={5} />
        <path className="fs-line-only" d="M240 236v100M150 284h180" />
        {windows([[166, 250, 22, 22], [204, 250, 22, 22], [254, 250, 22, 22], [292, 250, 22, 22]])}
        <path className="fs-door" d="M166 336v-26a16 16 0 0 1 32 0v26zM256 336v-26a16 16 0 0 1 32 0v26z" />
        {windows([[206, 300, 24, 22], [296, 300, 24, 22]])}

        <Palm x={352} height={150} late={2} />

        {/* A house with the curved Minangkabau roof of Negeri Sembilan */}
        <path className="fs-line-only" d="M444 316v20M482 316v20M526 316v20M570 316v20M606 316v20" />
        <path className="fs-wall" d="M432 262h188v54H432z" />
        {windows([[448, 274, 22, 28], [486, 274, 22, 28], [562, 274, 22, 28]])}
        <path className="fs-door" d="M522 316v-38h26v38z" />
        <path className="fs-roof" d="M392 190C434 236 480 244 526 244C572 244 618 236 660 190C652 228 642 252 636 266H416C410 252 400 228 392 190Z" />
        <path className="fs-roof" d="M470 206C488 228 506 232 526 232C546 232 564 228 582 206L568 246H484Z" />
        <path className="fs-line-only" d="M414 252C470 262 582 262 638 252" />
        {/* Its new wing carries the panels */}
        <path className="fs-wall" d="M628 290h100v46H628z" />
        <path className="fs-roof-dark" d="M616 262l124 30v10l-124 -30z" />
        <Panels from={[620, 262]} to={[736, 290]} count={4} />
        {windows([[642, 304, 22, 18], [690, 304, 22, 18]])}

        {/* A semi-detached house with a car charging */}
        <path className="fs-wall" d="M790 254h160v82H790z" />
        <path className="fs-roof" d="M776 258L870 190L964 258Z" />
        <Panels from={[880, 208]} to={[954, 262]} count={3} />
        {windows([[806, 268, 30, 24], [852, 268, 30, 24], [908, 268, 28, 24], [806, 304, 30, 22]])}
        <path className="fs-door" d="M862 336v-34h28v34z" />
        <path className="fs-post" d="M968 336v-34h12v34z" />
        <path className="fs-cable" d="M980 310c14 0 4 18 18 16" />
        <path className="fs-car" d="M996 326v-10l12 -4l10 -14h28l14 14l10 4v10z" />
        <path className="fs-window" d="M1020 302h12v10h-20zM1036 302h9l10 10h-19z" />
        <circle className="fs-wheel" cx="1014" cy="328" r="8" />
        <circle className="fs-wheel" cx="1054" cy="328" r="8" />

        <Palm x={1082} height={136} late={4} />

        {/* A factory with its battery store */}
        <path className="fs-wall" d="M1124 270h176v66h-176z" />
        <path className="fs-roof-dark" d="M1124 270v-32l44 32v-32l44 32v-32l44 32v-32l44 32z" />
        {[1124, 1168, 1212, 1256].map((x) => (
          <Panels key={x} from={[x + 5, 244]} to={[x + 39, 269]} count={1} />
        ))}
        {windows([[1138, 284, 24, 16], [1176, 284, 24, 16], [1214, 284, 24, 16], [1252, 284, 24, 16]])}
        <path className="fs-door" d="M1192 336v-26h40v26z" />
        <path className="fs-store" d="M1312 296h66v40h-66z" />
        <path className="fs-line-only" d="M1324 302v28M1336 302v28M1348 302v28" />
        <path className="fs-bolt" d="M1367 304l-9 14h7l-3 12l10 -16h-7z" />

        <Palm x={1394} height={108} late={1} />

        {/* The road, and i-Solar's van on it */}
        <path className="fs-road" d="M0 354C360 346 900 362 1440 350V388C900 400 360 384 0 392Z" />
        <path className="fs-lane" d="M0 372C360 365 900 380 1440 368" />
        <g transform="translate(0 340)">
          <g className="fs-van">
            <path className="fs-van-body" d="M0 34V8a6 6 0 0 1 6 -6h66a8 8 0 0 1 7 4l13 18a10 10 0 0 1 2 6v4z" />
            <path className="fs-window" d="M68 8h8l10 15H68z" />
            <text x="10" y="24">i-Solar</text>
            <path className="fs-line-only" d="M6 -3h54M12 2v-5M52 2v-5" />
            <circle className="fs-wheel" cx="20" cy="36" r="9" />
            <circle className="fs-wheel" cx="72" cy="36" r="9" />
          </g>
        </g>
      </svg>
      {ready && (
        <button type="button" className="foot-hold" onClick={() => setStill(!still)} aria-label={t(still ? "foot.play" : "foot.pause")}>
          {still ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
