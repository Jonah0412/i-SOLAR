// Small flat drawings for the marketplace, in the four brand colours.
import type { Product } from "./savings";

const lime = "var(--lime)",
  ink = "var(--navy)",
  sun = "var(--sun)",
  pale = "#cfdfa8";

const panelGrid = (x: number, y: number, w: number, h: number) => (
  <>
    <path d={`M${x + 10} ${y}H${x + w + 10}L${x + w} ${y + h}H${x}Z`} fill={ink} />
    {[1, 2, 3].map((k) => (
      <path
        key={k}
        d={`M${x + 10 + (w * k) / 4} ${y}l-10 ${h}`}
        stroke={pale}
        strokeWidth="1"
      />
    ))}
    <path d={`M${x + 5} ${y + h / 2}h${w}`} stroke={pale} strokeWidth="1" />
  </>
);

const drawings: Record<Product["art"], React.ReactNode> = {
  house: (
    <>
      <path d="M26 46h68v32H26z" fill={pale} />
      <path d="M16 48 60 16l44 32z" fill={lime} />
      {panelGrid(56, 26, 24, 18)}
      <path d="M52 58h16v20H52z" fill={ink} />
    </>
  ),
  factory: (
    <>
      <path d="M14 40h92v38H14z" fill={pale} />
      {panelGrid(20, 24, 34, 16)}
      {panelGrid(62, 24, 34, 16)}
      <path d="M22 52h12v10H22zm20 0h12v10H42zm20 0h12v10H62z" fill={lime} />
      <path d="M84 56h16v22H84z" fill={ink} />
    </>
  ),
  panel: (
    <>
      {panelGrid(30, 16, 50, 56)}
      <circle cx="98" cy="22" r="10" fill={sun} />
    </>
  ),
  battery: (
    <>
      <rect x="34" y="18" width="52" height="62" rx="8" fill={ink} />
      <rect x="50" y="10" width="20" height="8" rx="2" fill={ink} />
      <rect x="42" y="56" width="36" height="14" rx="3" fill={lime} />
      <rect x="42" y="38" width="36" height="14" rx="3" fill={lime} />
      <path d="m64 20-14 18h9l-3 14 14-19h-9z" fill={sun} />
    </>
  ),
  inverter: (
    <>
      <rect x="30" y="12" width="60" height="60" rx="8" fill={pale} />
      <rect x="40" y="22" width="40" height="20" rx="3" fill={ink} />
      <path d="M46 34q4-10 8 0t8 0 8 0" fill="none" stroke={sun} strokeWidth="2.5" />
      <circle cx="44" cy="58" r="4" fill={lime} />
      <path d="M54 72v12m16-12v12" stroke={ink} strokeWidth="4" />
    </>
  ),
  rail: (
    <>
      <path d="M14 34h92M14 62h92" stroke={ink} strokeWidth="8" />
      <path d="M30 24v48M60 24v48M90 24v48" stroke={lime} strokeWidth="6" />
      <path d="M25 29h10v10H25zm30 0h10v10H55zm30 0h10v10H85z" fill={sun} />
    </>
  ),
  screen: (
    <>
      <rect x="18" y="14" width="84" height="56" rx="6" fill={ink} />
      <path d="M30 58V44m12 14V34m12 24V40m12 18V26" stroke={lime} strokeWidth="7" />
      <path d="M76 36h16M76 46h12" stroke={sun} strokeWidth="4" />
      <path d="M50 70h20l4 12H46z" fill={pale} />
    </>
  ),
  tools: (
    <>
      <path d="m30 74 34-34" stroke={ink} strokeWidth="10" strokeLinecap="round" />
      <path d="M60 24a16 16 0 0 1 22-6L70 30l8 8 12-12a16 16 0 0 1-20 22z" fill={ink} />
      <path d="M20 20h30v10H20z" fill={sun} />
      <path d="M31 30h8v24h-8z" fill={lime} />
    </>
  ),
  paper: (
    <>
      <path d="M34 10h36l18 18v56H34z" fill={pale} />
      <path d="M70 10v18h18z" fill={lime} />
      <path d="M44 40h32M44 50h32M44 60h20" stroke={ink} strokeWidth="4" />
      <circle cx="74" cy="68" r="10" fill={sun} />
    </>
  ),
  drop: (
    <>
      {panelGrid(22, 46, 60, 30)}
      <path d="M62 8s16 18 16 28a16 16 0 0 1-32 0c0-10 16-28 16-28z" fill={lime} />
      <circle cx="96" cy="24" r="8" fill={sun} />
    </>
  ),
  coin: (
    <>
      <path d="M26 66h40v12H26zm0-16h40v12H26zm0-16h40v12H26z" fill={lime} />
      <circle cx="80" cy="42" r="24" fill={sun} />
      <path
        d="M80 28v28M88 34H76a6 6 0 0 0 0 12h8a6 6 0 0 1 0 12H72"
        fill="none"
        stroke={ink}
        strokeWidth="3"
      />
    </>
  ),
};

export default function Art({ kind }: { kind: Product["art"] }) {
  return (
    <svg className="art" viewBox="0 0 120 92" aria-hidden="true">
      {drawings[kind]}
    </svg>
  );
}
