// The front page: the picture, what I-SOLAR stands for, the question, three
// moments of a day, the ten-year sum and what is made for Malaysia.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { estimate, breakEven, fastest, money, segments, sources, type Segment } from "../savings";
import { useLang } from "./lang";
import { go, href } from "./nav";
import { calm, Dashboard, jump, Reveal, Songket, span, Steps } from "./parts";
import { buildings, segmentLabels, type Building } from "./buildings";
import { day, evening, hero, peek, sum, usage } from "./photos";

function Point() {
  const { t } = useLang();
  // Worked out once: the size that pays back soonest for four Malaysian bills.
  const examples = useMemo(
    () =>
      (["teres", "semid", "kedai", "kilang"] as Building[]).map((id) => {
        const b = buildings.find((x) => x.id === id)!,
          input = { segment: b.segment, bill: b.bill, roof: b.roof },
          e = estimate({ ...input, kwp: fastest(input) });
        return { b, e, year: breakEven(e.payback) };
      }),
    [],
  );
  const points = [
    [
      t("Higher-efficiency panels", "Panel berkecekapan lebih tinggi"),
      t(
        "N-type panels of about 600 W. In a TÜV NORD field test in Malaysia they made over 5% more energy for each rated watt than the older PERC type.",
        "Panel jenis-N sekitar 600 W. Dalam ujian lapangan TÜV NORD di Malaysia, panel ini menghasilkan lebih 5% tenaga bagi setiap watt berbanding jenis PERC yang lebih lama.",
      ),
    ],
    [
      t("Sized to break even sooner", "Saiz yang balik modal lebih cepat"),
      t(
        "The calculator tries each size against your TNB bill and picks the one that pays for itself soonest. Bigger is not always better.",
        "Kalkulator menguji setiap saiz dengan bil TNB anda dan memilih yang paling cepat balik modal. Lebih besar tidak semestinya lebih baik.",
      ),
    ],
    [
      t("A realistic break-even year", "Tahun balik modal yang realistik"),
      t(
        "Worked from TNB’s tariff and published Malaysian prices, shown as a range. No rebate is assumed, and nothing is promised that a survey has not checked.",
        "Dikira daripada tarif TNB dan harga Malaysia yang diterbitkan, ditunjukkan sebagai julat. Tiada rebat diandaikan, dan tiada janji sebelum tapak diperiksa.",
      ),
    ],
  ];
  return (
    <section className="band point" id="point">
      <h2>
        {t(
          "A realistic, higher-efficiency solar system with a faster break-even year",
          "Sistem solar berkecekapan tinggi yang realistik, dengan tahun balik modal lebih cepat",
        )}
      </h2>
      <div className="rules">
        {points.map(([name, text]) => (
          <article key={name}>
            <h3>{name}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <div className="scroll">
        <table className="examples">
          <thead>
            <tr>
              <th>{t("Your building", "Bangunan anda")}</th>
              <th>{t("TNB bill a month", "Bil TNB sebulan")}</th>
              <th>{t("Size", "Saiz")}</th>
              <th>{t("Bill with solar", "Bil dengan solar")}</th>
              <th>{t("Breaks even", "Balik modal")}</th>
            </tr>
          </thead>
          <tbody>
            {examples.map(({ b, e, year }) => (
              <tr key={b.id}>
                <th>{t(b.en, b.ms)}</th>
                <td>{money(b.bill)}</td>
                <td>{e.kwp} kWp</td>
                <td>{money(e.billAfter)}</td>
                <td>
                  <b>{year ? span(year) : "—"}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fine">
        {t("Estimates for a system installed in early 2027, with about 150 m² of roof for the shoplot. Source for the panel test: ", "Anggaran bagi sistem yang dipasang pada awal 2027, dengan bumbung kira-kira 150 m² untuk kedai. Sumber ujian panel: ")}
        <a href={sources.yieldTest.url} target="_blank" rel="noopener">
          pv magazine, 2023
        </a>
        .
      </p>
      <a className="pill-dark" href={href("build")}>
        {t("Find your break-even year", "Cari tahun balik modal anda")}
      </a>
    </section>
  );
}

function Moments() {
  const { t } = useLang();
  const [active, setActive] = useState(0),
    marks = useRef<HTMLDivElement>(null);
  const moments = [
    {
      lines: [t("make it", "hasilkan"), t("by day", "waktu siang")],
      text: t(
        "Panels on your roof run the building while the sun is up, so you buy less from TNB.",
        "Panel di bumbung menjana elektrik ketika matahari ada, jadi anda beli kurang daripada TNB.",
      ),
      photo: day,
    },
    {
      lines: [t("keep what", "simpan"), t("is left", "yang lebih")],
      text: t(
        "A battery holds spare power for the evening. It is worth adding when your nights are busy.",
        "Bateri menyimpan lebihan tenaga untuk waktu malam. Berbaloi jika anda banyak guna elektrik pada waktu malam.",
      ),
      photo: evening,
    },
    {
      lines: [t("see it", "lihat"), t("add up", "jumlahnya")],
      text: t(
        "One screen shows what you made, what you used and what came off the bill.",
        "Satu skrin menunjukkan apa yang dijana, apa yang digunakan dan berapa bil berkurang.",
      ),
      photo: usage,
    },
  ];
  useEffect(() => {
    const seen = new IntersectionObserver(
      (list) =>
        list.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.k))),
      { rootMargin: "-50% 0px -49% 0px" },
    );
    [...marks.current!.children].forEach((c) => seen.observe(c));
    return () => seen.disconnect();
  }, []);
  return (
    <section className="moments" aria-label={t("A day with solar", "Sehari dengan solar")}>
      <div className="stay">
        {moments.map((m, k) => (
          <article key={k} className={k === active ? "on" : ""}>
            <Steps lines={m.lines} />
            <img src={m.photo.src} alt={t(m.photo.en, m.photo.ms)} />
            <div>
              <p>{m.text}</p>
              <a className="pill-blue" href={href("build")}>
                {t("Build your system", "Bina sistem anda")}
              </a>
            </div>
          </article>
        ))}
        <div className="dots">
          {moments.map((m, k) => (
            <button
              key={k}
              aria-label={m.lines.join(" ")}
              aria-current={k === active}
              onClick={() => marks.current!.children[k].scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" })}
            />
          ))}
        </div>
      </div>
      <div className="marks" ref={marks} aria-hidden>
        {moments.map((_, k) => (
          <i key={k} data-k={k} />
        ))}
      </div>
    </section>
  );
}

const spans = [5, 10, 20];

// Money spent on power over the years, with and without panels.
function Sum() {
  const { t } = useLang();
  const [segment, setSegment] = useState<Segment>("Home"),
    [years, setYears] = useState(10);
  const bill = segment === "Home" ? 450 : segments[segment].bill,
    e = estimate({ segment, bill }),
    price = (e.price[0] + e.price[1]) / 2,
    stay = (y: number) => bill * 12 * y,
    solar = (y: number) => price + e.billAfter * 12 * y;
  const top = Math.max(stay(years), solar(years)),
    line = (f: (y: number) => number) =>
      Array.from({ length: years + 1 }, (_, y) => `${y ? "L" : "M"}${(400 * y) / years} ${150 - (140 * f(y)) / top}`).join("");
  return (
    <section className="sum framed" id="sum">
      <img src={sum.src} alt="" />
      <div className="sum-words">
        <Steps lines={[t("compared", "berbanding"), t("with only", "hanya"), t("paying", "membayar")]} />
        <p>
          {t(
            `What power costs you over the years on a ${money(bill)} monthly bill, with and without panels.`,
            `Kos elektrik anda selama bertahun-tahun bagi bil bulanan ${money(bill)}, dengan dan tanpa panel.`,
          )}
        </p>
        <a className="pill-blue" href={href("build")}>
          {t("Use your own bill", "Guna bil anda sendiri")}
        </a>
      </div>
      <figure className="chart">
        <div className="picks">
          <div role="group" aria-label={t("Building", "Bangunan")}>
            {(Object.keys(segmentLabels) as Segment[]).map((s) => (
              <button key={s} aria-pressed={s === segment} onClick={() => setSegment(s)}>
                {t(...segmentLabels[s])}
              </button>
            ))}
          </div>
          <div role="group" aria-label={t("Years", "Tahun")}>
            {spans.map((y) => (
              <button key={y} aria-pressed={y === years} onClick={() => setYears(y)}>
                {y} {t("yr", "thn")}
              </button>
            ))}
          </div>
        </div>
        <svg
          viewBox="0 0 400 156"
          role="img"
          aria-label={t(
            `Spend over ${years} years: ${money(stay(years))} without solar, ${money(solar(years))} with solar`,
            `Perbelanjaan ${years} tahun: ${money(stay(years))} tanpa solar, ${money(solar(years))} dengan solar`,
          )}
        >
          <path className="stay" d={line(stay)} />
          <path className="solar" d={line(solar)} />
        </svg>
        <dl aria-live="polite">
          <div className="stay">
            <dt>{t("Only paying TNB", "Hanya membayar TNB")}</dt>
            <dd>{money(stay(years))}</dd>
          </div>
          <div className="solar">
            <dt>{t(`With ${e.kwp} kWp of solar, system included`, `Dengan solar ${e.kwp} kWp, termasuk harga sistem`)}</dt>
            <dd>{money(solar(years))}</dd>
          </div>
        </dl>
        <figcaption>
          {t(
            `An estimate, not a quote. The system is priced at the middle of the market range, ${money(price)}. Tariffs are held still, and panel ageing, repairs, battery, rebates and tax relief are left out.`,
            `Anggaran sahaja, bukan sebut harga. Sistem dikira pada harga tengah pasaran, ${money(price)}. Tarif dikekalkan, dan penuaan panel, pembaikan, bateri, rebat serta pelepasan cukai tidak diambil kira.`,
          )}
        </figcaption>
      </figure>
    </section>
  );
}

function Malaysia() {
  const { t } = useLang();
  const items = [
    [t("TNB tariffs", "Tarif TNB"), t("Your bill is worked line by line on TNB’s Peninsular tariff.", "Bil anda dikira baris demi baris mengikut tarif TNB Semenanjung.")],
    ["Solar ATAP", t("Approval, export credit and size limits built into every estimate.", "Kelulusan, kredit eksport dan had saiz diambil kira dalam setiap anggaran.")],
    [t("Our kinds of building", "Jenis bangunan kita"), t("Terrace, semi-D, bungalow, shoplot and factory.", "Teres, semi-D, banglo, kedai dan kilang.")],
    [t("Two languages", "Dua bahasa"), t("Read the whole site in English or Bahasa Malaysia.", "Baca seluruh laman dalam Bahasa Inggeris atau Bahasa Malaysia.")],
    ["WhatsApp", t("Send your quote request the way Malaysians already talk.", "Hantar permintaan sebut harga melalui cara yang kita biasa guna.")],
    [t("Ringgit throughout", "Semua dalam Ringgit"), t("Every price and saving in RM.", "Setiap harga dan penjimatan dalam RM.")],
  ];
  return (
    <section className="band malaysia" id="malaysia">
      <h2>{t("Made for Malaysia", "Dibina untuk Malaysia")}</h2>
      <ol className="journey">
        {items.map(([name, text]) => (
          <li key={name}>
            <h3>{name}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Home() {
  const { t } = useLang();
  return (
    <>
      <section className="cover framed">
        <img src={hero.src} alt={t(hero.en, hero.ms)} />
        <h1>
          <span>{t("your own", "kuasa")}</span>
          <span>{t("solar", "solar")}</span>
          <span>{t("power", "anda")}</span>
        </h1>
        <Dashboard className="peek">
          <img src={peek.src} alt="" />
          <span>{t("Open dashboard", "Buka papan pemuka")}</span>
        </Dashboard>
        <p>
          {t(
            "Selamat datang. Solar prices, TNB savings, installers and monitoring for Malaysian homes, shoplots and factories.",
            "Selamat datang. Harga solar, penjimatan TNB, pemasang dan pemantauan untuk rumah, kedai dan kilang di Malaysia.",
          )}
        </p>
        <button className="down" onClick={() => jump("point")}>
          {t("Scroll", "Tatal")}
        </button>
      </section>

      <Point />
      <Songket />

      <section className="story" id="story">
        <Reveal className="say">
          <p>{t("When it comes to electricity, most of us only ever get one thing.", "Bab elektrik, kebanyakan kita hanya terima satu perkara.")}</p>
        </Reveal>
        <Reveal className="say pair-words">
          <b>{t("the", "bil")}</b>
          <b>{t("bill", "TNB")}</b>
        </Reveal>
        <Reveal className="say">
          <p>{t("What if your roof paid part of it?", "Bagaimana kalau bumbung anda bayar sebahagiannya?")}</p>
        </Reveal>
        <Reveal className="say pair-words">
          <b>{t("meet", "kenali")}</b>
          <button className="pill-blue" onClick={() => go("about")}>
            {t("About us", "Tentang kami")}
          </button>
          <b>I-SOLAR</b>
        </Reveal>
      </section>

      <Moments />
      <Sum />
      <Malaysia />
    </>
  );
}
