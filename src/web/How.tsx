// The six steps, the three ways to buy power, the rules, monitoring and the
// people who do the work.
import React from "react";
import { checked, estimate, money } from "../savings";
import { useLang } from "./lang";
import { href } from "./nav";
import { Banner, Dashboard, rm, Songket, Steps, years } from "./parts";
import { monitor, work } from "./photos";

// A RM 600 home bill, worked three ways.
function Compare() {
  const { t } = useLang();
  const solar = estimate({ segment: "Home", bill: 600 }),
    stored = estimate({ segment: "Home", bill: 600, battery: true });
  const rows = [
    [t("To pay up front", "Bayaran permulaan"), t("Nothing", "Tiada"), rm(solar.price, t), rm(stored.price, t)],
    [t("Bill each month", "Bil setiap bulan"), money(600), money(solar.billAfter), money(stored.billAfter)],
    [t("Saved a year", "Jimat setahun"), t("Nothing", "Tiada"), money(solar.savings), money(stored.savings)],
    [t("Pays for itself in", "Balik modal dalam"), t("Never", "Tidak"), years(solar.payback, t), years(stored.payback, t)],
    [t("Power after dark", "Elektrik waktu malam"), t("From TNB", "Daripada TNB"), t("From TNB", "Daripada TNB"), t("Battery first", "Bateri dahulu")],
    [t("Spare power", "Lebihan tenaga"), t("None", "Tiada"), t("Bill credit", "Kredit bil"), t("Stored, then credit", "Disimpan, kemudian kredit")],
  ];
  return (
    <section className="band compare-ways" id="compare">
      <h2>{t("How they compare", "Perbandingan")}</h2>
      <p>{t(`A home with a ${money(600)} monthly bill. Market estimates, checked ${checked}.`, `Rumah dengan bil bulanan ${money(600)}. Anggaran pasaran, disemak ${checked}.`)}</p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <td />
              <th>{t("Stay on the bill", "Kekal dengan bil")}</th>
              <th className="ours">Solar</th>
              <th>{t("Solar and battery", "Solar dan bateri")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, a, b, c]) => (
              <tr key={name}>
                <th>{name}</th>
                <td>{a}</td>
                <td className="ours">{b}</td>
                <td>{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function How() {
  const { t } = useLang();
  const journey = [
    [t("Check", "Semak"), t("See the size, price and break-even year for your bill in under a minute.", "Lihat saiz, harga dan tahun balik modal untuk bil anda dalam masa kurang seminit.")],
    [t("Choose", "Pilih"), t("Pick a system, battery and services, and build a quote request.", "Pilih sistem, bateri dan perkhidmatan, dan sediakan permintaan sebut harga.")],
    [t("Survey and quote", "Tinjauan dan sebut harga"), t("An installer checks your roof and wiring and gives a firm price.", "Pemasang memeriksa bumbung dan pendawaian dan memberi harga tetap.")],
    [t("Apply and install", "Mohon dan pasang"), t("Solar ATAP approval, then panels, inverter and meters go in.", "Kelulusan Solar ATAP, kemudian panel, inverter dan meter dipasang.")],
    [t("Monitor", "Pantau"), t("Watch generation, the bill and peak demand on one screen.", "Pantau penjanaan, bil dan permintaan puncak dalam satu skrin.")],
    [t("Maintain", "Selenggara"), t("Cleaning, checks and repairs keep the output up.", "Pembersihan, pemeriksaan dan baik pulih mengekalkan hasil.")],
  ];
  const rules = [
    {
      name: "Solar ATAP",
      when: t("Running since 1 January 2026", "Berjalan sejak 1 Januari 2026"),
      points: [
        t("Homes: up to 5 kW on single phase and 15 kW on three phase.", "Rumah: sehingga 5 kW bagi satu fasa dan 15 kW bagi tiga fasa."),
        t("Businesses: up to your maximum demand, no more than 1 MW.", "Perniagaan: sehingga permintaan maksimum anda, tidak melebihi 1 MW."),
        t("Extra power sent to the grid earns credit: homes at TNB’s energy charge, businesses at the average market price.", "Lebihan tenaga ke grid mendapat kredit: rumah pada caj tenaga TNB, perniagaan pada harga pasaran purata."),
        t("Credit is for the same month only. It is not carried forward.", "Kredit untuk bulan yang sama sahaja. Tidak dibawa ke hadapan."),
      ],
    },
    {
      name: t("SuRIA Home rebate", "Rebat SuRIA Home"),
      when: t("Apply by 31 March 2027, while funds last", "Mohon sebelum 31 Mac 2027, selagi peruntukan ada"),
      points: [
        t("RM 600 for each kW for homes, up to RM 3,000.", "RM 600 bagi setiap kW untuk rumah, sehingga RM 3,000."),
        t("The system must be installed and sent to TNB by 30 June 2027.", "Sistem mesti dipasang dan dihantar kepada TNB sebelum 30 Jun 2027."),
        t("Paid after installation, if you qualify.", "Dibayar selepas pemasangan, jika layak."),
      ],
    },
    {
      name: t("Green tax allowance for companies", "Elaun cukai hijau untuk syarikat"),
      when: t("Changing on 31 December 2026", "Berubah pada 31 Disember 2026"),
      points: [
        t("The 60% allowance for solar on its own ends on 31 December 2026.", "Elaun 60% untuk solar sahaja tamat pada 31 Disember 2026."),
        t("Budget 2027 proposes a 100% allowance for solar with battery storage from 1 January 2027. It is not law yet.", "Belanjawan 2027 mencadangkan elaun 100% untuk solar berserta bateri mulai 1 Januari 2027. Ia belum menjadi undang-undang."),
        t("Ask your tax adviser before counting on either.", "Rujuk penasihat cukai anda sebelum bergantung pada mana-mana."),
      ],
    },
  ];
  const shows = [
    t("Solar made today and this month", "Solar dijana hari ini dan bulan ini"),
    t("What the TNB bill is so far, and what solar took off", "Bil TNB setakat ini, dan berapa dikurangkan oleh solar"),
    t("Peak demand, and which department caused it", "Permintaan puncak, dan jabatan puncanya"),
    t("Alerts for machines that need attention", "Amaran bagi mesin yang perlu perhatian"),
  ];
  const trades = [
    [t("Solar installers", "Pemasang solar"), t("Survey, design, fit and commission.", "Tinjau, reka bentuk, pasang dan uji.")],
    [t("Electricians", "Juruelektrik"), t("Wiring, protection and metering.", "Pendawaian, perlindungan dan meter.")],
    [t("Roofers", "Kontraktor bumbung"), t("Roof checks, mounting and sealing.", "Periksa bumbung, pemasangan rel dan kalis air.")],
    [t("Panel and battery suppliers", "Pembekal panel dan bateri"), t("Listed with your price and warranty.", "Disenaraikan dengan harga dan waranti anda.")],
    [t("Cleaning and repair teams", "Pasukan cuci dan baik pulih"), t("Keep systems producing.", "Pastikan sistem terus menjana.")],
  ];
  return (
    <>
      <Banner image={work.src} alt={t(work.en, work.ms)} lines={[t("how", "cara"), "I-SOLAR", t("works", "berfungsi")]} />

      <section className="band" id="steps">
        <h2>{t("From your bill to your roof", "Daripada bil ke bumbung anda")}</h2>
        <ol className="journey">
          {journey.map(([name, text], k) => (
            <li key={name}>
              <b>{k + 1}</b>
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Compare />

      <section className="band" id="rules">
        <h2>{t("Incentives and rules", "Insentif dan peraturan")}</h2>
        <p>
          {t(`As checked on ${checked}. Confirm the current terms with `, `Disemak pada ${checked}. Sahkan terma semasa dengan `)}
          <a href="https://www.seda.gov.my" target="_blank" rel="noopener">
            SEDA
          </a>
          {t(" and ", " dan ")}
          <a href="https://www.mgtc.gov.my" target="_blank" rel="noopener">
            MGTC
          </a>
          {t(" before you decide.", " sebelum membuat keputusan.")}
        </p>
        <div className="rules">
          {rules.map((r) => (
            <article key={r.name}>
              <h3>{r.name}</h3>
              <b>{r.when}</b>
              <ul>
                {r.points.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <Songket />

      <section className="band split monitoring" id="monitoring">
        <div>
          <h2>{t("After installation, see what it is doing", "Selepas dipasang, lihat prestasinya")}</h2>
          <ul>
            {shows.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p>{t("The demo dashboard is a separate site, filled with simulated readings from a factory.", "Papan pemuka demo ialah laman berasingan, berisi bacaan simulasi daripada sebuah kilang.")}</p>
          <Dashboard className="pill-dark" />
        </div>
        <img src={monitor.src} alt={t(monitor.en, monitor.ms)} />
      </section>

      <section className="band trades" id="suppliers">
        <div>
          <Steps lines={[t("who we", "kami"), t("are looking", "sedang"), t("for", "mencari")]} />
          <p>{t("List your panels, batteries or services where buyers already know their bill, their roof and what they want.", "Senaraikan panel, bateri atau perkhidmatan anda di tempat pembeli sudah tahu bil, bumbung dan kehendak mereka.")}</p>
          <a className="pill-dark" href={href("contact")}>
            {t("Ask to be listed", "Mohon disenaraikan")}
          </a>
        </div>
        <ul>
          {trades.map(([name, text]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
