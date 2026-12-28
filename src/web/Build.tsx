// Pick a building, enter the TNB bill, choose a size in kW and compare.
import React, { useMemo, useState } from "react";
import { Check, Plus } from "lucide-react";
import Art from "../Art";
import {
  assume,
  breakEven,
  categories,
  checked,
  estimate,
  fastest,
  largest,
  money,
  products,
  segments,
  sizeSteps,
  type Category,
  type Input,
} from "../savings";
import type { Lines } from "../tnb";
import { buildings, type Building } from "./buildings";
import { useLang } from "./lang";
import { Banner, rm, span, years, type Add, type Item } from "./parts";
import { build as photo } from "./photos";
import { categoryNames, productText, segmentNotes } from "./words";

const lineNames: [keyof Lines, string, string][] = [
  ["energy", "Energy charge", "Caj tenaga"],
  ["capacity", "Capacity charge", "Caj kapasiti"],
  ["network", "Network charge", "Caj rangkaian"],
  ["incentive", "Efficiency incentive", "Insentif kecekapan"],
  ["retail", "Retail charge", "Caj peruncitan"],
  ["levy", "Renewable energy fund (1.6%)", "Kumpulan Wang Tenaga Boleh Baharu (1.6%)"],
  ["tax", "Service tax (8%)", "Cukai perkhidmatan (8%)"],
];
const exact = (v: number) => (v < 0 ? "− RM " : "RM ") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Build({ quote, add, show }: { quote: Item[]; add: Add; show: () => void }) {
  const { t } = useLang();
  const [type, setType] = useState<Building>("semid"),
    building = buildings.find((b) => b.id === type)!,
    segment = building.segment,
    [bill, setBill] = useState(building.bill),
    [price, setPrice] = useState(segments.Factory.rate),
    [daytime, setDaytime] = useState(segments.Home.daytime),
    [roof, setRoof] = useState(""),
    [battery, setBattery] = useState(false),
    // A picked size in kWp, or "cover" the daytime use, or the "fastest" payback.
    [size, setSize] = useState<number | "cover" | "fastest">("fastest"),
    [category, setCategory] = useState<Category>("Complete systems");

  function pick(id: Building) {
    const b = buildings.find((x) => x.id === id)!;
    setType(id);
    setBill(b.bill);
    setDaytime(segments[b.segment].daytime);
    setRoof(b.roof ? String(b.roof) : "");
    setSize("fastest");
  }

  const base: Input = { segment, bill, rate: price, daytime, roof: Number(roof) || undefined, battery };
  const most = largest(segment, base.roof),
    least = segment === "Home" ? 1 : segment === "Business" ? 5 : 30;
  const best = useMemo(() => fastest(base), [segment, bill, price, daytime, roof, battery]);
  const kwp = size === "cover" ? undefined : size === "fastest" ? best || undefined : size,
    result = estimate({ ...base, kwp }),
    year = breakEven(result.payback);

  // The same bill against each common size.
  const rows = sizeSteps(segment)
    .filter((k) => k <= most)
    .map((k) => estimate({ ...base, kwp: k }));

  const count = (id: string) => quote.find((q) => q.id === id)?.count ?? 0;
  const step = segment === "Home" ? 0.5 : segment === "Business" ? 1 : 5;

  return (
    <>
      <Banner image={photo.src} alt={t(photo.en, photo.ms)} lines={[t("build", "bina"), t("your", "sistem"), t("system", "anda")]} />

      <section className="band planner" id="calculator">
        <div className="calc" aria-label={t("Solar savings calculator", "Kalkulator penjimatan solar")}>
          <h2>{t("Your TNB bill, with and without solar", "Bil TNB anda, dengan dan tanpa solar")}</h2>
          <div className="tabs types" role="group" aria-label={t("Type of building", "Jenis bangunan")}>
            {buildings.map((b) => (
              <button key={b.id} className={type === b.id ? "on" : ""} aria-pressed={type === b.id} onClick={() => pick(b.id)}>
                {t(b.en, b.ms)}
              </button>
            ))}
          </div>
          <label>
            <span>
              {t("Monthly TNB bill", "Bil TNB bulanan")}
              <b>
                RM
                <input type="number" min="0" aria-label={t("Monthly TNB bill in ringgit", "Bil TNB bulanan dalam ringgit")} value={bill || ""} onChange={(e) => setBill(Math.max(0, Number(e.target.value)))} />
              </b>
            </span>
            <input type="range" min="0" max={segments[segment].billMax} step={segments[segment].billMax / 200} value={Math.min(bill, segments[segment].billMax)} aria-label={t("Monthly TNB bill slider", "Gelangsar bil TNB bulanan")} onChange={(e) => setBill(Number(e.target.value))} />
            <small>
              {t(`About ${Math.round(result.use).toLocaleString("en-US")} kWh a month`, `Kira-kira ${Math.round(result.use).toLocaleString("en-US")} kWh sebulan`)}
            </small>
          </label>

          <div className="sizing">
            <label htmlFor="kwp">
              <span>
                {t("Solar system size", "Saiz sistem solar")}
                <b>
                  <output htmlFor="kwp">{result.kwp} kWp</output>
                </b>
              </span>
            </label>
            <input id="kwp" type="range" min={Math.min(least, most)} max={most} step={step} value={result.kwp} aria-label={t("Solar system size in kW", "Saiz sistem solar dalam kW")} onChange={(e) => setSize(Number(e.target.value))} />
            <div className="tabs" role="group" aria-label={t("Size", "Saiz")}>
              <button className={size === "fastest" ? "on" : ""} aria-pressed={size === "fastest"} onClick={() => setSize("fastest")}>
                {t("Fastest break-even", "Balik modal terpantas")}
              </button>
              <button className={size === "cover" ? "on" : ""} aria-pressed={size === "cover"} onClick={() => setSize("cover")}>
                {t("Cover my daytime use", "Cukup untuk waktu siang")}
              </button>
            </div>
          </div>

          <label>
            <span>
              {t("Power used in daytime", "Elektrik digunakan waktu siang")}
              <b>{Math.round(daytime * 100)}%</b>
            </span>
            <input type="range" min="0.1" max="0.95" step="0.05" value={daytime} onChange={(e) => setDaytime(Number(e.target.value))} />
          </label>
          <div className="two">
            <label>
              {t("Roof area, m² (optional)", "Luas bumbung, m² (pilihan)")}
              <input type="number" min="0" placeholder={t("Not sure", "Tidak pasti")} value={roof} onChange={(e) => setRoof(e.target.value)} />
            </label>
            {segment === "Factory" && (
              <label>
                {t("Bill ÷ units, RM per kWh", "Bil ÷ unit, RM sekWh")}
                <input type="number" min="0.1" max="1" step="0.01" value={price || ""} onChange={(e) => setPrice(Number(e.target.value))} />
              </label>
            )}
          </div>
          <label className="check-row">
            <input type="checkbox" checked={battery} onChange={(e) => setBattery(e.target.checked)} />
            {t("Add a battery", "Tambah bateri")}
          </label>
        </div>

        <div className="calc answer" aria-live="polite">
          {result.kwp > 0 ? (
            <>
              <div className="bills">
                {(
                  [
                    [t("Bill now", "Bil sekarang"), result.monthlyBill, "now"],
                    [t("With solar", "Dengan solar"), result.billAfter, "after"],
                  ] as const
                ).map(([name, v, k]) => (
                  <div key={k} className={k}>
                    <span>{name}</span>
                    <i style={{ width: `${(100 * v) / (result.monthlyBill || 1)}%` }} />
                    <b>{money(v)}</b>
                  </div>
                ))}
              </div>
              <p className="saving">
                {t("You save about", "Anda jimat kira-kira")} <strong>{money(result.savings)}</strong> {t("a year", "setahun")}
              </p>
              <p className="breakeven">
                {year ? (
                  <>
                    {t("Breaks even in", "Balik modal pada")} <strong>{span(year)}</strong>
                    <small>
                      {years(result.payback, t)}
                      {t(", installed early 2027", ", dipasang awal 2027")}
                    </small>
                  </>
                ) : (
                  t("Does not pay for itself within 25 years.", "Tidak balik modal dalam 25 tahun.")
                )}
              </p>
              <dl>
                <dt>{t("System", "Sistem")}</dt>
                <dd>
                  {result.kwp} kWp, {result.panels} {t("panels", "panel")}
                  {result.battery ? t(`, ${result.battery} kWh battery`, `, bateri ${result.battery} kWh`) : ""}
                </dd>
                <dt>{t("Roof needed", "Bumbung diperlukan")}</dt>
                <dd>
                  {t("About", "Kira-kira")} {result.roof.toLocaleString("en-US")} m²
                </dd>
                <dt>{t("Installed price", "Harga dipasang")}</dt>
                <dd>{rm(result.price, t)}</dd>
                <dt>{t("Solar made a year", "Tenaga dijana setahun")}</dt>
                <dd>{Math.round(result.generation).toLocaleString("en-US")} kWh</dd>
              </dl>
              {result.limitedBy && <p>{result.limitedBy === "roof" ? t("Sized to fit your roof area.", "Disaizkan mengikut luas bumbung anda.") : t(...segmentNotes[segment])}</p>}
              <button
                className="cta"
                onClick={() => {
                  add({
                    id: `calc-${result.kwp}-${result.battery}`,
                    name: t(
                      `${result.kwp} kWp solar system${result.battery ? ` with ${result.battery} kWh battery` : ""}, installed`,
                      `Sistem solar ${result.kwp} kWp${result.battery ? ` dengan bateri ${result.battery} kWh` : ""}, dipasang`,
                    ),
                    price: result.price,
                  });
                  show();
                }}
              >
                {t("Add this system to my quote", "Tambah sistem ini ke sebut harga")}
              </button>
            </>
          ) : (
            <p>{t("Enter your monthly bill to see the result.", "Masukkan bil bulanan anda untuk melihat keputusan.")}</p>
          )}
        </div>
      </section>

      {result.lines && result.kwp > 0 && (
        <section className="band" id="bill">
          <h2>{t("Your monthly bill, line by line", "Bil bulanan anda, baris demi baris")}</h2>
          <div className="scroll">
            <table className="lines">
              <thead>
                <tr>
                  <th>{t("TNB charge", "Caj TNB")}</th>
                  <th>{t("Now", "Sekarang")}</th>
                  <th>{t("With solar", "Dengan solar")}</th>
                </tr>
              </thead>
              <tbody>
                {lineNames
                  .filter(([k]) => result.lines!.now[k] || result.lines!.after[k])
                  .map(([k, en, ms]) => (
                    <tr key={k}>
                      <th>{t(en, ms)}</th>
                      <td>{exact(result.lines!.now[k])}</td>
                      <td>{exact(result.lines!.after[k])}</td>
                    </tr>
                  ))}
                <tr>
                  <th>{t("Credit for power sent to the grid", "Kredit tenaga dihantar ke grid")}</th>
                  <td>{exact(0)}</td>
                  <td>{exact(-result.lines.credit)}</td>
                </tr>
                <tr className="total">
                  <th>{t("Total", "Jumlah")}</th>
                  <td>{exact(result.lines.now.total)}</td>
                  <td>{exact(result.lines.after.total - result.lines.credit)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="fine">
            {t(
              "TNB Peninsular tariff from 1 July 2025. The monthly fuel adjustment (AFA) is left out because it changes each month. Sabah, Sarawak and Labuan have different tariffs.",
              "Tarif TNB Semenanjung mulai 1 Julai 2025. Pelarasan bahan api bulanan (AFA) tidak dimasukkan kerana berubah setiap bulan. Sabah, Sarawak dan Labuan mempunyai tarif berbeza.",
            )}
          </p>
        </section>
      )}

      {rows.length > 0 && (
        <section className="band" id="sizes">
          <h2>{t("Compare sizes against your bill", "Bandingkan saiz dengan bil anda")}</h2>
          <p>
            {t(`Your bill today is ${money(bill)} a month.`, `Bil anda sekarang ${money(bill)} sebulan.`)} {t("Press a size to use it above.", "Tekan saiz untuk gunakannya di atas.")}
          </p>
          <div className="scroll">
            <table className="sizes">
              <thead>
                <tr>
                  <th>{t("Size", "Saiz")}</th>
                  <th>{t("Installed price", "Harga dipasang")}</th>
                  <th>{t("Bill a month", "Bil sebulan")}</th>
                  <th>{t("Saved a year", "Jimat setahun")}</th>
                  <th>{t("Breaks even", "Balik modal")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => {
                  const y = breakEven(e.payback);
                  return (
                    <tr key={e.kwp} className={e.kwp === result.kwp ? "on" : ""}>
                      <th>
                        <button aria-pressed={e.kwp === result.kwp} onClick={() => setSize(e.kwp)}>
                          {e.kwp} kWp
                        </button>
                      </th>
                      <td>{rm(e.price, t)}</td>
                      <td>{money(e.billAfter)}</td>
                      <td>{money(e.savings)}</td>
                      <td>{y ? span(y) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="fine">
            {t(
              `Each kWp is taken to make ${assume.yield.toLocaleString("en-US")} kWh a year. Homes are credited at TNB’s energy charge and businesses at an assumed market price of RM ${segments.Business.exportRate} a kWh, for the same month only. Rebates and tax relief are not taken off.`,
              `Setiap kWp dianggap menjana ${assume.yield.toLocaleString("en-US")} kWh setahun. Rumah dikreditkan pada caj tenaga TNB dan perniagaan pada harga pasaran andaian RM ${segments.Business.exportRate} sekWh, untuk bulan yang sama sahaja. Rebat dan pelepasan cukai tidak ditolak.`,
            )}
          </p>
        </section>
      )}

      <section className="band" id="marketplace">
        <h2>{t("Marketplace", "Pasaran")}</h2>
        <p>{t(`Market price estimates checked ${checked}. Add what you need and send one request.`, `Anggaran harga pasaran disemak pada ${checked}. Tambah apa yang perlu dan hantar satu permintaan.`)}</p>
        <div className="tabs chips" role="group" aria-label={t("Category", "Kategori")}>
          {categories.map((c) => (
            <button key={c} className={category === c ? "on" : ""} aria-pressed={category === c} onClick={() => setCategory(c)}>
              {t(...categoryNames[c])}
            </button>
          ))}
        </div>
        <ul className="shelf">
          {products
            .filter((p) => p.category === category)
            .map((p) => {
              const [name, detail] = productText(p, t);
              return (
                <li key={p.id}>
                  <Art kind={p.art} />
                  <h3>{name}</h3>
                  <p>{detail}</p>
                  {p.price ? (
                    <b className="tag">
                      {rm(p.price, t)}
                      {p.unit && <small> {t(p.unit, "seunit")}</small>}
                    </b>
                  ) : (
                    <b className="tag ask">{t("Price on quote", "Harga mengikut sebut harga")}</b>
                  )}
                  <button className={count(p.id) ? "added" : "outline"} onClick={() => add({ id: p.id, name, price: p.price })}>
                    {count(p.id) ? <Check /> : <Plus />}
                    {count(p.id) ? t(`In quote (${count(p.id)})`, `Dalam sebut harga (${count(p.id)})`) : t("Add to quote", "Tambah")}
                  </button>
                </li>
              );
            })}
        </ul>
      </section>
    </>
  );
}
