// The frame around every page: header, menu, footer and quote list.
import React, { useEffect, useState } from "react";
import { Copy, Menu, MessageCircle, Minus, Plus, X } from "lucide-react";
import { company } from "../company";
import { type Range } from "../savings";
import { useLang } from "./lang";
import { go, href, pages, type Page } from "./nav";
import { Dashboard, rm, Songket, Steps, type Add, type Item } from "./parts";
import { closing, footer } from "./photos";

function stored(): Item[] {
  try {
    return JSON.parse(localStorage.isolarQuote);
  } catch {
    return [];
  }
}

const clock = () =>
  new Intl.DateTimeFormat("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());

const Mark = () => (
  <svg viewBox="0 0 40 32" aria-hidden>
    <path d="M12 2H39L35 10H8ZM7 13H20L11 31H0ZM23 13H34L30 21H19Z" />
  </svg>
);

// WhatsApp opens its own contact list when no number is set.
export const whatsapp = (text: string) =>
  `https://wa.me/${company.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

export default function Shell({
  page,
  children,
}: {
  page: Page;
  children: (shop: { quote: Item[]; add: Add; show: () => void }) => React.ReactNode;
}) {
  const { t, lang, set } = useLang();
  const [menu, setMenu] = useState(false),
    [quote, setQuote] = useState<Item[]>(stored),
    [show, setShow] = useState(false),
    [note, setNote] = useState("");

  useEffect(() => setMenu(false), [page]);
  useEffect(() => {
    try {
      localStorage.isolarQuote = JSON.stringify(quote);
    } catch {
      // Private browsing: the list lasts until the page closes.
    }
  }, [quote]);
  useEffect(() => {
    if (!show && !menu) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setShow(false);
      setMenu(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [show, menu]);

  const add: Add = (item, by = 1) => {
    setNote("");
    setQuote((list) => {
      const had = list.find((q) => q.id === item.id);
      if (!had) return by > 0 ? [...list, { ...item, count: by }] : list;
      return list
        .map((q) => (q === had ? { ...item, count: q.count + by } : q))
        .filter((q) => q.count > 0);
    });
  };
  const priced = quote.filter((q) => q.price),
    total: Range = [0, 1].map((k) =>
      priced.reduce((v, q) => v + q.price![k] * q.count, 0),
    ) as Range,
    asked = quote.length - priced.length,
    items = quote.reduce((v, q) => v + q.count, 0);

  const request = [
    t(`Quote request for ${company.name}`, `Permintaan sebut harga untuk ${company.name}`),
    "",
    ...quote.map(
      (q) =>
        `${q.count} × ${q.name}` +
        (q.price
          ? ` (${rm([q.price[0] * q.count, q.price[1] * q.count], t)})`
          : t(" (price on quote)", " (harga mengikut sebut harga)")),
    ),
    "",
    priced.length ? t(`Market estimate for priced items: ${rm(total, t)}`, `Anggaran pasaran bagi item berharga: ${rm(total, t)}`) : "",
    t("My monthly TNB bill:", "Bil TNB bulanan saya:"),
    t("My name, phone and site address:", "Nama, telefon dan alamat tapak:"),
  ].join("\n");

  function copy() {
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(request))
      .then(
        () => setNote(t("Copied. Paste it into WhatsApp or email.", "Disalin. Tampal dalam WhatsApp atau e-mel.")),
        () => setNote(t("Select the text above and copy it.", "Pilih teks di atas dan salin.")),
      );
  }

  const link = (p: Page, en: string, ms: string, className?: string) => (
    <a className={className} href={href(p)} aria-current={p === page ? "page" : undefined} onClick={() => setMenu(false)}>
      {t(en, ms)}
    </a>
  );
  const language = (
    <div className="language" role="group" aria-label={t("Language", "Bahasa")}>
      <button aria-pressed={lang === "en"} onClick={() => set("en")}>
        EN
      </button>
      <button aria-pressed={lang === "ms"} onClick={() => set("ms")}>
        BM
      </button>
    </div>
  );

  return (
    <div className="home" data-page={page}>
      <header className="home-top">
        <a className="logo" href={href("home")}>
          <Mark />
          {company.name}
        </a>
        <span className="fill" />
        {pages.slice(1).map(([p, en, ms]) => (
          <React.Fragment key={p}>{link(p, en, ms, "nav-link")}</React.Fragment>
        ))}
        {language}
        <Dashboard className="nav-link dash">{t("Dashboard", "Papan pemuka")}</Dashboard>
        <button className="round-menu" title="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      {menu && (
        <div className="sitemenu" role="navigation" aria-label={t("Pages", "Halaman")}>
          {pages.map(([p, en, ms]) => (
            <React.Fragment key={p}>{link(p, en, ms)}</React.Fragment>
          ))}
          <Dashboard className="">{t("Dashboard", "Papan pemuka")}</Dashboard>
        </div>
      )}

      {children({ quote, add, show: () => setShow(true) })}

      <section className="closing">
        <div>
          <Steps lines={[t("from roof", "dari bumbung"), t("to savings", "ke penjimatan")]} />
          <button className="pill-dark" onClick={() => go(page === "build" ? "contact" : "build")}>
            {page === "build" ? t("Talk to us", "Hubungi kami") : t("Build your system", "Bina sistem anda")}
          </button>
        </div>
        <img src={closing.src} alt="" />
      </section>

      <Songket />
      <footer className="home-foot framed">
        <img src={footer.src} alt="" />
        <div className="big-logo">
          <Mark />
          {company.name}
        </div>
        <ul>
          {pages.slice(1).map(([p, en, ms]) => (
            <li key={p}>{link(p, en, ms)}</li>
          ))}
          <li>
            <Dashboard className="">{t("Dashboard", "Papan pemuka")}</Dashboard>
          </li>
          <li>{link("credits", "Photo credits", "Kredit foto")}</li>
        </ul>
        <p>
          {company.city} {clock()}
        </p>
      </footer>
      <p className="legal">
        {t(
          `${company.name} demonstration. Prices are market estimates and not offers. Photos are from Wikimedia Commons and are not ${company.name} projects. Dashboard readings and bills are simulated. No equipment is connected and no payment is taken.`,
          `Demonstrasi ${company.name}. Harga ialah anggaran pasaran, bukan tawaran. Foto daripada Wikimedia Commons dan bukan projek ${company.name}. Bacaan dan bil di papan pemuka ialah simulasi. Tiada peralatan disambungkan dan tiada bayaran diambil.`,
        )}
      </p>

      <div className="dock">
        <button onClick={() => setShow(true)}>
          {t("My quote", "Sebut harga saya")}
          {items > 0 && <em>{items}</em>}
        </button>
        {page === "build" ? (
          <Dashboard className="">{t("Dashboard", "Papan pemuka")}</Dashboard>
        ) : (
          <a href={href("build")}>{t("Get a price", "Kira harga")}</a>
        )}
      </div>

      {show && (
        <div className="quote-back" onClick={() => setShow(false)}>
          <aside className="quote" role="dialog" aria-modal="true" aria-label={t("My quote request", "Permintaan sebut harga saya")} onClick={(e) => e.stopPropagation()}>
            <header>
              <h2>{t("My quote", "Sebut harga saya")}</h2>
              <span className="fill" />
              <button title={t("Close", "Tutup")} autoFocus onClick={() => setShow(false)}>
                <X />
              </button>
            </header>
            {quote.length === 0 ? (
              <>
                <p>{t("Nothing here yet.", "Belum ada apa-apa.")}</p>
                <a className="pill-blue" href={href("build")} onClick={() => setShow(false)}>
                  {t("Browse the marketplace", "Lihat pasaran")}
                </a>
              </>
            ) : (
              <>
                <ul>
                  {quote.map((q) => (
                    <li key={q.id}>
                      <div>
                        {q.name}
                        <small>
                          {q.price ? rm([q.price[0] * q.count, q.price[1] * q.count], t) : t("Price on quote", "Harga mengikut sebut harga")}
                        </small>
                      </div>
                      <button title={t(`Remove one ${q.name}`, `Buang satu ${q.name}`)} onClick={() => add(q, -1)}>
                        <Minus />
                      </button>
                      <b>{q.count}</b>
                      <button title={t(`Add one ${q.name}`, `Tambah satu ${q.name}`)} onClick={() => add(q)}>
                        <Plus />
                      </button>
                    </li>
                  ))}
                </ul>
                {priced.length > 0 && (
                  <p className="total">
                    {t("Market estimate", "Anggaran pasaran")}
                    <strong>{rm(total, t)}</strong>
                  </p>
                )}
                {asked > 0 && (
                  <p>{t(`${asked} item${asked > 1 ? "s" : ""} will be priced in the quote.`, `${asked} item akan dihargakan dalam sebut harga.`)}</p>
                )}
                <textarea readOnly rows={7} aria-label={t("Quote request text", "Teks permintaan sebut harga")} value={request} />
                <a className="pill-blue" href={whatsapp(request)} target="_blank" rel="noopener">
                  <MessageCircle />
                  {t("Send on WhatsApp", "Hantar melalui WhatsApp")}
                </a>
                <button className="pill-blue" onClick={copy}>
                  <Copy />
                  {t("Copy quote request", "Salin permintaan")}
                </button>
                <p aria-live="polite">{note}</p>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
