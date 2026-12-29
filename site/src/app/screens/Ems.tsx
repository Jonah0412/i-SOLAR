// EMS: see the system and control it. One screen for
// the phone app and the desktop dashboard, and for staff looking at a
// customer's system. Company and factory accounts only.
import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, BatteryCharging, Car, Check, Lock, PlugZap } from "lucide-react";
import { useAccount, useApp, useStored, type Key } from "../ctx";
import { sum, type Member } from "../data";
import { Bar, Card, Pills } from "../ui";
import { Columns, Lines } from "../charts";
import { faulty, inverters, live, modes, share, teamOf, useEms, type Actor, type Entry, type Inverter, type Mode } from "../ems/model";
import { readState, whatsappNumber } from "../staff/store";
import { spans, useSeries, type Span } from "./Energy";
import { hourName } from "./Overview";
import Factory from "./Factory";
import { Weather } from "../weather";

type Ask = { title: string; text: string; verb: string; run: () => void; cancel?: () => void };
// One part at a time, so the screen is never a wall of controls.
const parts = ["live", "controls", "rules", "plant"] as const;
type Part = (typeof parts)[number];

/** "Are you sure", with the change spelled out. */
function Confirm({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  const { t } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current!.showModal();
  }, []);
  // Closing the dialog itself hands the focus back to what opened it.
  const close = () => ref.current!.close();
  const done = useRef(false);
  return (
    <dialog ref={ref} className="confirm" aria-labelledby="ask-title" onClose={() => (done.current || ask.cancel?.(), onClose())}>
      <h2 id="ask-title">{ask.title}</h2>
      <p>{ask.text}</p>
      <div className="actions">
        <button type="button" className="button" onClick={close}>
          {t("ems.cancel")}
        </button>
        <button type="button" className="button primary" onClick={() => ((done.current = true), ask.run(), close())}>
          {ask.verb}
        </button>
      </div>
    </dialog>
  );
}

function Stat({ name, value, unit, note, className = "" }: { name: string; value: string; unit: string; note?: string; className?: string }) {
  return (
    <Card className={`big-stat span-3 ${className}`}>
      <h2>{name}</h2>
      <p className="figure">
        <span style={{ "--n": value.length } as React.CSSProperties}>{value}</span> <small>{unit}</small>
      </p>
      {note && <p className="under">{note}</p>}
    </Card>
  );
}

type ViewAs = { team: Member[]; value: string; onChange: (id: string) => void };

export default function Ems({ actor, viewAs, plant, start = "live" }: { actor: Actor; viewAs?: ViewAs; plant?: boolean; start?: Part }) {
  const account = useAccount();
  const { t, num, day, siteName, locale } = useApp();
  const [part, setPart] = useState<Part>(start);
  const { profile, today, now } = account;
  const { settings, log, change } = useEms(profile);
  const [site, setSite] = useState("all");
  const [span, setSpan] = useState<Span>("day");
  const [ask, setAsk] = useState<Ask | null>(null);
  const [toast, setToast] = useState(0);
  const [mode, setMode] = useState(settings.mode);
  const [reserve, setReserve] = useState(settings.reserve);
  const [ev, setEv] = useState(settings.ev);
  const [limit, setLimit] = useState(settings.exportLimit);
  const [rules, setRules] = useState(settings.rules);
  // The same list as Settings and Notifications.
  const [numbers, setNumbers] = useStored(`isolar.app.${profile.id}.numbers`, profile.whatsapp);
  const [to, setTo] = useState(numbers);
  const series = useSeries(account, span, site);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(0), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const list = inverters(profile);
  const sites = profile.sites.filter((s) => site === "all" || s.id === site);
  const at = live(account, settings);
  const whole = site === "all";
  const kwh = (v: number) => num(v, v < 100 ? 1 : 0);
  const index = (id: string) => profile.sites.findIndex((s) => s.id === id);
  const nowKw = sum(list.filter((i) => whole || i.site === site).map((i) => at.each[i.id]));
  const madeToday = sum(today.slice(0, now).map((h) => sum(sites.map((s) => h.gen[index(s.id)]))));
  const installed = sum(profile.sites.map((s) => s.kwp));
  const roof = (id: string) => siteName(profile.sites.find((s) => s.id === id)!);
  const members = teamOf(profile);
  const off = (id: string) => settings.off.includes(id);

  const health = (some: Inverter[]) => {
    if (some.every((i) => !share(i, settings.off))) return "offline" as const;
    return some.some((i) => faulty(profile, i) || share(i, settings.off) < 1) ? ("check" as const) : ("normal" as const);
  };
  const state = health(list.filter((i) => whole || i.site === site));
  const chip = (s: "normal" | "check" | "offline" | "isOff") => <span className={`chip ${s === "normal" ? "good" : "warn"}`}>{t(`ems.${s}`)}</span>;

  /** Ask first, then save the change under this person's name and say so. */
  const confirm = (title: string, text: string, verb: string, patch: Parameters<typeof change>[0], action: string, values?: Entry["values"], cancel?: () => void) =>
    setAsk({
      title,
      text,
      verb,
      cancel,
      run: () => {
        change(patch, { by: actor.name, action, values });
        setToast(Date.now());
      },
    });

  /** "Inverter 2", or "Inverter 2, string 3". */
  const label = (id: string) => {
    const parts = id.split("-");
    const string = parts.length > 2 && /^\d+$/.test(parts[parts.length - 2]) ? parts.pop() : undefined;
    const n = parts.pop()!;
    const name = t("ems.inverter", { n });
    return { site: parts.join("-"), isString: !!string, name: string ? `${name}, ${t("ems.string", { n: string })}` : name };
  };

  function flip(id: string) {
    const on = off(id);
    const { site, name, isString } = label(id);
    const values = { name, site: roof(site) };
    confirm(
      t(on ? "ems.onTitle" : "ems.offTitle", values),
      t(on ? "ems.onText" : isString ? "ems.offStringText" : "ems.offText"),
      t(on ? "ems.turnOn" : "ems.turnOff"),
      { off: on ? settings.off.filter((x) => x !== id) : [...settings.off, id] },
      on ? "on" : "off",
      { id },
    );
  }

  // Plain functions, not components, so that a switch keeps the keyboard focus.
  const toggle = (id: string, what: string, under = false) => (
    <span className="switch">
      {!actor.may && <Lock size={16} aria-hidden="true" />}
      <input type="checkbox" role="switch" aria-label={what} checked={!under && !off(id)} disabled={!actor.may || under} title={actor.may ? undefined : t("ems.locked")} onChange={() => flip(id)} />
    </span>
  );
  const locked = !actor.may && (
    <p className="locked">
      <Lock size={16} aria-hidden="true" />
      {t("ems.locked")}
    </p>
  );

  const said = (e: Entry) => {
    const v = e.values ?? {};
    const given: Record<string, string | number> = { ...v };
    if (v.id) {
      const { site, name } = label(String(v.id));
      given.name = `${name}, ${roof(site)}`;
    }
    if (v.mode) given.mode = t(`ems.mode.${v.mode as Mode}`);
    return t(`ems.log.${e.action}` as Key, given);
  };

  const { handled } = readState();
  const active = [
    ...account.alerts
      .filter((a) => (a.type === "low" || a.type === "offline" || a.type === "cleaning") && (Date.parse(account.date) - Date.parse(a.date)) / 86_400_000 < 7)
      .filter((a) => whole || !a.site || a.site === site)
      // One that i-Solar has marked handled stays listed, and says so: the fault
      // may not be fixed yet.
      .map((a) => ({ key: a.id, what: t(`al.${a.type}`), where: a.site ? roof(a.site) : "", when: handled.includes(a.id) ? `${day(a.date)} · ${t("ems.handled")}` : day(a.date) })),
    ...settings.off.filter((id) => whole || label(id).site === site).map((id) => ({ key: id, what: t("ems.alertOff", { name: label(id).name }), where: roof(label(id).site), when: "" })),
  ];

  const unit = (v: number) => `${kwh(v)} kWh`;
  const hourly = span === "day";
  const madeSeries = hourly ? today.map((h) => sum(sites.map((s) => h.gen[index(s.id)]))) : series.made;
  const usedSeries = hourly ? today.map((h) => h.use) : series.used;
  const chart = [
    { name: t("ch.made"), colour: "gen" as const, values: madeSeries },
    ...(whole ? [{ name: t("ch.used"), colour: "use" as const, values: usedSeries }] : []),
  ];
  const battery = at.battery;
  const changedBattery = mode !== settings.mode || reserve !== settings.reserve;
  const changedEv = ev.limit !== settings.ev.limit || ev.from !== settings.ev.from || ev.to !== settings.ev.to;
  const same = (a: string, b: string) => whatsappNumber(a) === whatsappNumber(b);
  const listed = (n: string) => to.some((x) => same(x, n));
  const people = [...members.map((m) => ({ name: m.name, phone: m.phone })), ...[...numbers, ...to].filter((n, i, all) => all.findIndex((x) => same(x, n)) === i && !members.some((m) => same(m.phone, n))).map((n) => ({ name: "", phone: n }))];
  const changedRules = rules.low !== settings.rules.low || rules.offline !== settings.rules.offline || to.length !== numbers.length || !numbers.every(listed);
  const time = (n: number) => new Date(n).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="grid ems">
      <div className="span-12 ems-parts">
        <Pills label={t("ems.part")} value={part} onChange={setPart} options={parts.filter((id) => plant || id !== "plant").map((id) => ({ id, name: t(`ems.tab.${id}`) }))} />
      </div>
      {part !== "plant" && (
      <div className="span-12 ems-bar">
        {profile.sites.length > 1 && <Pills label={t("ems.site")} value={site} onChange={setSite} options={[{ id: "all", name: t("ems.allSites") }, ...profile.sites.map((s) => ({ id: s.id, name: siteName(s) }))]} />}
        {viewAs && viewAs.team.length > 1 && (
          <label className="view-as">
            {t("ems.viewAs")}
            <select value={viewAs.value} onChange={(e) => viewAs.onChange(e.target.value)}>
              {viewAs.team.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({t(`role.${m.role}`)})
                </option>
              ))}
            </select>
          </label>
        )}
        <p className="ems-health">
          {t("ems.health")} {chip(state)}
        </p>
      </div>
      )}
      {part === "plant" && (
        <div className="span-12">
          <Factory />
        </div>
      )}
      {!actor.may && part !== "plant" && (
        <div className="status span-12">
          <Lock aria-hidden="true" />
          <p>
            <strong>{t(actor.staff ? "ems.salesView" : "ems.viewOnly")}</strong>
          </p>
        </div>
      )}

      {part === "live" && (
        <>
      <Stat className="sky" name={t("ems.solarNow")} value={kwh(nowKw)} unit="kW" note={nowKw < 0.05 ? t("ems.dark") : at.held > 0.05 && whole ? t("ems.held", { kw: kwh(at.held) }) : undefined} />
      <Stat name={t("ems.madeToday")} value={kwh(madeToday)} unit="kWh" />
      {whole ? (
        <>
          {/* The battery is named here so that solar, grid and battery add up to the use. */}
          <Stat
            name={t("ems.useNow")}
            value={kwh(at.used)}
            unit="kW"
            note={profile.battery && battery && Math.abs(battery.flow) > 0.05 ? t(battery.flow > 0 ? "ems.charging" : "ems.discharging", { kw: kwh(Math.abs(battery.flow)) }) : undefined}
          />
          <Stat name={t(at.grid >= 0 ? "ems.import" : "ems.export")} value={kwh(Math.abs(at.grid))} unit="kW" />
        </>
      ) : (
        <>
          <Stat name={t("ov.size")} value={num(sites[0].kwp)} unit="kWp" />
          <Stat name={t("ems.ofSize")} value={num((nowKw / sites[0].kwp) * 100)} unit="%" />
        </>
      )}

      <Card title={t("ems.chart")} className="span-12" extra={<Pills label={t("en.span")} value={span} onChange={setSpan} options={spans.map((id) => ({ id, name: t(`en.${id}`) }))} />}>
        <p className="hint">{t(hourly ? "ov.curve" : `en.title.${span}`)}</p>
        {hourly ? (
          <Lines key={span + site} label={t("ems.chart")} x={today.map((_, h) => hourName(h))} series={chart} unit={unit} height={260} expectedFrom={now} expectedName={t("ch.expected")} />
        ) : (
          <Columns key={span + site} label={t("ems.chart")} x={series.x} full={series.full} series={chart} unit={unit} height={260} />
        )}
      </Card>
      <Card title={t("ems.alerts")} className="span-6">
        {active.length ? (
          <ul className="list">
            {active.map((a) => (
              <li key={a.key}>
                <p>
                  <strong>{a.what}</strong>
                  <span>{[a.where, a.when].filter(Boolean).join(" · ")}</span>
                </p>
                <AlertTriangle className="warned" size={20} aria-hidden="true" />
              </li>
            ))}
          </ul>
        ) : (
          <p className="fine">
            <Check size={20} aria-hidden="true" />
            {t("ems.noAlerts")}
          </p>
        )}
      </Card>

      <Weather className="span-6" />
        </>
      )}

      {part === "controls" && (
        <>

      <Card title={t("ems.inverters")} className="span-12">
        {locked}
        <div className="roofs">
          {sites.map((s) => {
            const own = list.filter((i) => i.site === s.id);
            return (
              <section key={s.id} aria-label={siteName(s)}>
                <div className="roof-head">
                  <h3>{siteName(s)}</h3>
                  {chip(health(own))}
                </div>
                <ul className="inverters">
                  {own.map((i) => {
                    const on = i.strings.filter((x) => !off(x)).length;
                    const low = faulty(profile, i);
                    const name = t("ems.inverter", { n: i.n });
                    return (
                      <li key={i.id}>
                        <div className="inverter">
                          <p>
                            <strong>{name}</strong>
                            <span>
                              {kwh(at.each[i.id])} kW · {num(i.kw, i.kw % 1 ? 1 : 0)} kWp
                            </span>
                          </p>
                          {chip(off(i.id) ? "isOff" : low || on < i.strings.length ? "check" : "normal")}
                          {toggle(i.id, t("ems.switch", { name, site: siteName(s) }))}
                        </div>
                        <details>
                          <summary>{t("ems.strings", { on: off(i.id) ? 0 : on, total: i.strings.length })}</summary>
                          <ul>
                            {i.strings.map((x, k) => (
                              <li key={x}>
                                <span>
                                  {t("ems.string", { n: k + 1 })}
                                  {low && k === 2 && <em>{t("ems.low")}</em>}
                                </span>
                                <span>{kwh(off(x) || off(i.id) ? 0 : (at.each[i.id] / Math.max(1, on)) * (low && k === 2 ? 0.4 : 1))} kW</span>
                                {toggle(x, t("ems.switch", { name: `${name}, ${t("ems.string", { n: k + 1 })}`, site: siteName(s) }), off(i.id))}
                              </li>
                            ))}
                          </ul>
                        </details>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </Card>

      {profile.battery && battery && (
        <Card title={t("ems.battery")} className="span-6">
          <p className="mid">
            <BatteryCharging aria-hidden="true" />
            {num(battery.level * 100)}%
          </p>
          <Bar share={battery.level} label={t("ems.battery")} />
          <p className="hint">{battery.flow > 0.05 ? t("ems.charging", { kw: kwh(battery.flow) }) : battery.flow < -0.05 ? t("ems.discharging", { kw: kwh(-battery.flow) }) : t("ems.holding")}</p>
          <p className="field-name">{t("ems.mode")}</p>
          <fieldset disabled={!actor.may}>
            <Pills label={t("ems.mode")} value={mode} onChange={setMode} options={modes.map((id) => ({ id, name: t(`ems.mode.${id}`) }))} />
            <p className="hint">{t(`ems.modeHelp.${mode}`)}</p>
            <label>
              {t("ems.reserve", { n: reserve })}
              <input type="range" min={10} max={100} step={5} value={reserve} onChange={(e) => setReserve(Number(e.target.value))} />
            </label>
            <button
              type="button"
              className="button"
              disabled={!changedBattery}
              onClick={() => confirm(t("ems.change"), t("ems.batteryText", { mode: t(`ems.mode.${mode}`), n: reserve }), t("ems.apply"), { mode, reserve, from: { date: account.date, hour: now, held: (battery.level * profile.battery!.kwh) } }, "battery", { mode, n: reserve }, () => (setMode(settings.mode), setReserve(settings.reserve)))}
            >
              {t("ems.apply")}
            </button>
          </fieldset>
          {locked}
        </Card>
      )}

      {profile.ev && (
        <Card title={t("ems.ev")} className="span-6">
          <p className="mid">
            <Car aria-hidden="true" />
            {settings.ev.on ? t("ems.evCharging", { kw: num(at.ev) }) : t("ems.evIdle")}
          </p>
          <fieldset disabled={!actor.may}>
            <button
              type="button"
              className="button primary"
              onClick={() =>
                settings.ev.on
                  ? confirm(t("ems.stopTitle"), t("ems.stopText"), t("ems.stop"), { ev: { ...settings.ev, on: false } }, "evStop")
                  : confirm(t("ems.startTitle"), t("ems.startText", { n: settings.ev.limit }), t("ems.start"), { ev: { ...settings.ev, on: true } }, "evStart")
              }
            >
              <PlugZap size={18} aria-hidden="true" />
              {t(settings.ev.on ? "ems.stop" : "ems.start")}
            </button>
            <label>
              {t("ems.evLimit", { n: ev.limit })}
              <input type="range" min={4} max={profile.ev.kw} value={ev.limit} onChange={(e) => setEv({ ...ev, limit: Number(e.target.value) })} />
            </label>
            {ev.from === ev.to && <p className="error">{t("ems.e.hours")}</p>}
            <div className="two">
              <label>
                {t("ems.from")}
                <input type="time" value={ev.from} onChange={(e) => setEv({ ...ev, from: e.target.value })} />
              </label>
              <label>
                {t("ems.to")}
                <input type="time" value={ev.to} onChange={(e) => setEv({ ...ev, to: e.target.value })} />
              </label>
            </div>
            <button
              type="button"
              className="button"
              disabled={!changedEv || !ev.from || !ev.to || ev.from === ev.to}
              onClick={() => confirm(t("ems.change"), t("ems.evText", { n: ev.limit, from: ev.from, to: ev.to }), t("ems.apply"), { ev: { ...ev, on: settings.ev.on } }, "ev", { n: ev.limit, from: ev.from, to: ev.to }, () => setEv(settings.ev))}
            >
              {t("ems.apply")}
            </button>
          </fieldset>
          {locked}
        </Card>
      )}

      <Card title={t("ems.limit")} className="span-6">
        <fieldset disabled={!actor.may}>
          <label>
            {t("ems.limitValue", { n: num(limit) })}
            <input type="range" min={0} max={Math.round(installed)} value={limit} onChange={(e) => setLimit(Number(e.target.value))} />
          </label>
          {limit === 0 && <p className="hint">{t("ems.limitZero")}</p>}
          <button
            type="button"
            className="button"
            disabled={limit === settings.exportLimit}
            onClick={() => confirm(t("ems.change"), t("ems.limitText", { n: num(limit) }), t("ems.apply"), { exportLimit: limit }, "limit", { n: num(limit) }, () => setLimit(settings.exportLimit))}
          >
            {t("ems.apply")}
          </button>
        </fieldset>
        {locked}
      </Card>

        </>
      )}

      {part === "rules" && (
        <>
      <Card title={t("ems.rules")} className="span-12">
        <fieldset disabled={!actor.may}>
          <label>
            {t("ems.lowRule", { n: rules.low })}
            <input type="range" min={30} max={95} step={5} value={rules.low} onChange={(e) => setRules({ ...rules, low: Number(e.target.value) })} />
          </label>
          <p className="hint">{t("ems.lowNew")}</p>
          <ul className="toggles">
            <li>
              <label>
                <span>{t("ems.offlineRule")}</span>
                <input type="checkbox" role="switch" checked={rules.offline} onChange={(e) => setRules({ ...rules, offline: e.target.checked })} />
              </label>
            </li>
          </ul>
          <p className="field-name">{t("ems.who")}</p>
          <ul className="toggles">
            {people.map((m) => (
              <li key={m.phone}>
                <label>
                  <span>
                    {m.name || m.phone} {m.name && <small>{m.phone}</small>}
                  </span>
                  <input type="checkbox" role="switch" checked={listed(m.phone)} onChange={(e) => setTo(e.target.checked ? [...to, m.phone] : to.filter((x) => !same(x, m.phone)))} />
                </label>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="button"
            disabled={!changedRules || !to.length}
            onClick={() =>
              setAsk({
                title: t("ems.change"),
                text: t("ems.rulesText"),
                verb: t("ems.saveRules"),
                cancel: () => (setRules(settings.rules), setTo(numbers)),
                run: () => {
                  setNumbers(to);
                  change({ rules }, { by: actor.name, action: "rules" });
                  setToast(Date.now());
                },
              })
            }
          >
            {t("ems.saveRules")}
          </button>
          {!to.length && <p className="error">{t("ems.e.nobody")}</p>}
        </fieldset>
        {locked}
      </Card>

      <Card title={t("ems.logTitle")} className="span-12">
        {log.length ? (
          <ul className="log">
            {log.slice(0, 12).map((e, i) => (
              <li key={e.at + "-" + i}>
                <span>
                  <strong>{e.by}</strong> · {said(e)}
                </span>
                <time dateTime={new Date(e.at).toISOString()}>{time(e.at)}</time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="hint">{t("ems.noLog")}</p>
        )}
        <p className="hint">{t("ems.sim")}</p>
      </Card>
        </>
      )}

      {ask && <Confirm ask={ask} onClose={() => setAsk(null)} />}
      <p className="toast" role="status">
        {toast ? (
          <span key={toast}>
            <Check size={18} aria-hidden="true" />
            {t("ems.applied")}
          </span>
        ) : null}
      </p>
    </div>
  );
}
