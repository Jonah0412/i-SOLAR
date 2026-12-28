// Questions, grouped.
import React, { useState } from "react";
import { assume, checked } from "../savings";
import { useLang, type T } from "./lang";
import { href } from "./nav";
import { Banner, Steps } from "./parts";
import { questions } from "./photos";

const groups = (t: T): [string, [string, string][]][] => [
  [t("Prices", "Harga"), [
    [t("Are these prices what I will pay?", "Adakah ini harga yang akan saya bayar?"), t(`No. They are published Malaysian market estimates, checked ${checked}. An installer gives the firm price after seeing your roof and wiring.`, `Tidak. Ia anggaran pasaran Malaysia yang diterbitkan, disemak ${checked}. Pemasang memberi harga tetap selepas melihat bumbung dan pendawaian anda.`)],
    [t("Can I pay on this site?", "Boleh saya bayar di laman ini?"), t("No. You build a quote request here and send it. Nothing is charged.", "Tidak. Anda sediakan permintaan sebut harga dan hantar. Tiada bayaran dikenakan.")],
    [t("How is the break-even year worked out?", "Bagaimana tahun balik modal dikira?"), t(`Your TNB bill is turned into kWh, each kWp of panels is taken to make ${assume.yield.toLocaleString("en-US")} kWh a year, and the price is divided by what the bill falls by in a year.`, `Bil TNB anda ditukar kepada kWh, setiap kWp panel dianggap menjana ${assume.yield.toLocaleString("en-US")} kWh setahun, dan harga dibahagikan dengan pengurangan bil setahun.`)],
  ]],
  [t("Battery", "Bateri"), [
    [t("Do I need a battery?", "Perlukah saya bateri?"), t("Often not. It adds cost and helps most when you use power at night or need backup. Turn it on in the calculator to see the difference for your bill.", "Selalunya tidak. Ia menambah kos dan paling berguna jika anda banyak guna elektrik waktu malam atau perlukan sandaran. Hidupkan dalam kalkulator untuk lihat bezanya.")],
    [t("Will solar lower my factory’s demand charge?", "Adakah solar mengurangkan caj permintaan kilang saya?"), t("Do not count on it. A cloudy half hour can still set your peak, so the calculator leaves demand charges out.", "Jangan bergantung padanya. Setengah jam mendung masih boleh menentukan puncak, jadi kalkulator tidak mengambil kira caj permintaan.")],
  ]],
  [t("Rules", "Peraturan"), [
    [t("Do I need approval?", "Perlukah kelulusan?"), t("Yes. Solar connected to the grid is applied for under Solar ATAP before it is switched on. Your installer prepares the application.", "Ya. Solar yang disambung ke grid perlu dimohon di bawah Solar ATAP sebelum dihidupkan. Pemasang anda sediakan permohonan.")],
    [t("Can I sell spare power?", "Boleh saya jual lebihan tenaga?"), t("Spare power earns credit against the same month’s bill. It is not paid in cash and it is not carried forward.", "Lebihan tenaga mendapat kredit untuk bil bulan yang sama. Ia tidak dibayar tunai dan tidak dibawa ke hadapan.")],
  ]],
  [t("Dashboard", "Papan pemuka"), [
    [t("Are the dashboard figures real?", "Adakah angka papan pemuka benar?"), t("No. The plant, readings and bills are simulated to show how the monitoring works.", "Tidak. Kilang, bacaan dan bil ialah simulasi untuk menunjukkan cara pemantauan berfungsi.")],
    [t("Can it switch my machines?", "Boleh ia matikan mesin saya?"), t("No. It only shows readings. Your own team does any switching.", "Tidak. Ia hanya memaparkan bacaan. Pasukan anda sendiri yang mengawal suis.")],
  ]],
];

export default function Faq() {
  const { t } = useLang();
  const all = groups(t),
    [group, setGroup] = useState(0);
  return (
    <>
      <Banner image={questions.src} alt={t(questions.en, questions.ms)} lines={[t("your", "soalan"), t("questions", "anda"), t("answered", "dijawab")]} />
      <section className="band faq" id="questions">
        <div role="group" aria-label={t("Topic", "Topik")} className="topics">
          {all.map(([name], k) => (
            <button key={k} aria-pressed={k === group} onClick={() => setGroup(k)}>
              {name}
            </button>
          ))}
        </div>
        <div>
          {all[group][1].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
          <div className="more">
            <Steps lines={[t("still have", "masih ada"), t("a question?", "soalan?")]} />
            <a className="pill-blue" href={href("contact")}>
              {t("Contact us", "Hubungi kami")}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
