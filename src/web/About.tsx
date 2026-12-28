// What the company is. Only what I-SOLAR offers is said here: no dates,
// project counts or certificates until the company supplies them.
import React from "react";
import { company } from "../company";
import { useLang } from "./lang";
import { href } from "./nav";
import { Banner, Songket } from "./parts";
import { about, street } from "./photos";

export default function About() {
  const { t } = useLang();
  const offer = [
    [t("Price it", "Kira harga"), t("System size, installed price, TNB bill and break-even year, before anyone visits.", "Saiz sistem, harga dipasang, bil TNB dan tahun balik modal, sebelum sesiapa datang.")],
    [t("Request it", "Mohon sebut harga"), t("One quote request for panels, batteries, installation and Solar ATAP paperwork.", "Satu permintaan sebut harga untuk panel, bateri, pemasangan dan urusan Solar ATAP.")],
    [t("Monitor it", "Pantau"), t("A dashboard that shows solar, the bill and peak demand in one place.", "Papan pemuka yang menunjukkan solar, bil dan permintaan puncak di satu tempat.")],
  ];
  const promises = [
    t("Prices are shown as ranges, with the date they were checked.", "Harga ditunjukkan sebagai julat, berserta tarikh disemak."),
    t("Savings come from TNB’s tariff, and the assumptions are on the page.", "Penjimatan dikira daripada tarif TNB, dan andaian ditunjukkan."),
    t("No rebate is counted until you qualify for it.", "Rebat tidak dikira sehingga anda layak."),
    t("Simulated figures are labelled simulated.", "Angka simulasi dilabel sebagai simulasi."),
  ];
  return (
    <>
      <Banner image={about.src} alt={t(about.en, about.ms)} lines={[t("about", "tentang"), company.name]} />

      <section className="band" id="who">
        <h2>{t("Solar for Malaysia, in one place", "Solar untuk Malaysia, di satu tempat")}</h2>
        <p>
          {t(
            `${company.name} is a Malaysian solar marketplace and monitoring service for homes, shoplots and factories. It puts the price, the paperwork, the people and the readings together, so you can decide with numbers you can check.`,
            `${company.name} ialah pasaran solar dan perkhidmatan pemantauan di Malaysia untuk rumah, kedai dan kilang. Ia menyatukan harga, urusan dokumen, tenaga kerja dan bacaan, supaya anda boleh membuat keputusan dengan angka yang boleh disemak.`,
          )}
        </p>
        <div className="rules">
          {offer.map(([name, text]) => (
            <article key={name}>
              <h3>{name}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <Songket />

      <section className="band split" id="promise">
        <div>
          <h2>{t("How we show numbers", "Cara kami tunjukkan angka")}</h2>
          <ul>
            {promises.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <a className="pill-dark" href={href("contact")}>
            {t("Talk to us", "Hubungi kami")}
          </a>
        </div>
        <img src={street.src} alt={t(street.en, street.ms)} />
      </section>

      <section className="band" id="area">
        <h2>{t("Where the figures apply", "Kawasan yang diliputi")}</h2>
        <p>
          {t(
            "Tariffs and Solar ATAP on this site are for Peninsular Malaysia. Sabah, Labuan and Sarawak have their own utilities and rules, so ask us before relying on an estimate there.",
            "Tarif dan Solar ATAP di laman ini untuk Semenanjung Malaysia. Sabah, Labuan dan Sarawak mempunyai pembekal dan peraturan sendiri, jadi tanya kami sebelum bergantung pada anggaran di sana.",
          )}
        </p>
      </section>
    </>
  );
}
