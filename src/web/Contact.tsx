// An enquiry the visitor sends themselves: there is no server behind the site.
import React, { useState } from "react";
import { Copy, Mail, MessageCircle, Phone } from "lucide-react";
import { company } from "../company";
import { money } from "../savings";
import { buildings, type Building } from "./buildings";
import { useLang } from "./lang";
import { Banner } from "./parts";
import { contact } from "./photos";
import { whatsapp } from "./Shell";

const states = [
  "Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis",
  "Pulau Pinang", "Selangor", "Terengganu", "Kuala Lumpur", "Putrajaya", "Sabah", "Sarawak", "Labuan",
];
const outside = ["Sabah", "Sarawak", "Labuan"];

export default function Contact() {
  const { t } = useLang();
  const [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [state, setState] = useState("Selangor"),
    [type, setType] = useState<Building>("teres"),
    [bill, setBill] = useState(""),
    [more, setMore] = useState(""),
    [note, setNote] = useState("");
  const building = buildings.find((b) => b.id === type)!;
  const message = [
    t(`Hello ${company.name}, I would like a solar quote.`, `Hai ${company.name}, saya mahu sebut harga solar.`),
    `${t("Name", "Nama")}: ${name}`,
    `${t("Phone", "Telefon")}: ${phone}`,
    `${t("State", "Negeri")}: ${state}`,
    `${t("Building", "Bangunan")}: ${t(building.en, building.ms)}`,
    `${t("Monthly TNB bill", "Bil TNB bulanan")}: ${bill ? money(Number(bill)) : ""}`,
    ...(more ? [more] : []),
  ].join("\n");
  function copy() {
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(message))
      .then(
        () => setNote(t("Copied.", "Disalin.")),
        () => setNote(t("Select the text and copy it.", "Pilih teks dan salin.")),
      );
  }
  return (
    <>
      <Banner image={contact.src} alt={t(contact.en, contact.ms)} lines={[t("talk", "hubungi"), t("to us", "kami")]} />
      <section className="band planner enquiry" id="enquiry">
        <form className="calc" onSubmit={(e) => e.preventDefault()}>
          <h2>{t("Ask for a quote", "Minta sebut harga")}</h2>
          <div className="two">
            <label>
              {t("Your name", "Nama anda")}
              <input value={name} autoComplete="name" onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              {t("Phone number", "Nombor telefon")}
              <input value={phone} type="tel" autoComplete="tel" placeholder="01X-XXX XXXX" onChange={(e) => setPhone(e.target.value)} />
            </label>
          </div>
          <div className="two">
            <label>
              {t("State", "Negeri")}
              <select value={state} onChange={(e) => setState(e.target.value)}>
                {states.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              {t("Building", "Bangunan")}
              <select value={type} onChange={(e) => setType(e.target.value as Building)}>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {t(b.en, b.ms)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            {t("Monthly TNB bill (RM)", "Bil TNB bulanan (RM)")}
            <input type="number" min="0" value={bill} onChange={(e) => setBill(e.target.value)} />
          </label>
          <label>
            {t("Anything else", "Maklumat lain")}
            <textarea rows={3} value={more} onChange={(e) => setMore(e.target.value)} />
          </label>
          {outside.includes(state) && (
            <p className="warn">
              {t(
                `The estimates on this site use TNB tariffs and Solar ATAP, which do not cover ${state}.`,
                `Anggaran di laman ini menggunakan tarif TNB dan Solar ATAP, yang tidak meliputi ${state}.`,
              )}
            </p>
          )}
        </form>
        <div className="calc">
          <h2>{t("Your message", "Mesej anda")}</h2>
          <pre aria-label={t("Message text", "Teks mesej")}>{message}</pre>
          <a className="pill-blue" href={whatsapp(message)} target="_blank" rel="noopener">
            <MessageCircle />
            {t("Send on WhatsApp", "Hantar melalui WhatsApp")}
          </a>
          <button className="pill-dark" onClick={copy}>
            <Copy />
            {t("Copy message", "Salin mesej")}
          </button>
          <p aria-live="polite">{note}</p>
          {company.email && (
            <a href={`mailto:${company.email}?subject=Solar quote request&body=${encodeURIComponent(message)}`}>
              <Mail /> {company.email}
            </a>
          )}
          {company.phone ? (
            <a href={`tel:${company.phone}`}>
              <Phone /> {company.phone}
            </a>
          ) : (
            <p className="fine">
              {t(
                "WhatsApp will ask which contact to send it to: choose the person who sent you this link.",
                "WhatsApp akan tanya kepada siapa mahu dihantar: pilih orang yang menghantar pautan ini kepada anda.",
              )}
            </p>
          )}
        </div>
      </section>
    </>
  );
}
