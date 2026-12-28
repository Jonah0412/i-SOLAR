// Who took each photo, as their licences ask.
import React from "react";
import { useLang } from "./lang";
import { Banner } from "./parts";
import { about, credits } from "./photos";

export default function Credits() {
  const { t, lang } = useLang();
  return (
    <>
    <Banner image={about.src} alt={about[lang]} lines={[t("photo", "kredit"), t("credits", "foto")]} />
    <section className="band credits" id="credits">
      <p>
        {t(
          "Photos are from Wikimedia Commons, resized and cropped. They show other people’s buildings and equipment, not I-SOLAR projects.",
          "Foto daripada Wikimedia Commons, diubah saiz dan dipotong. Ia menunjukkan bangunan dan peralatan pihak lain, bukan projek I-SOLAR.",
        )}
      </p>
      <ul>
        {credits.map((c) => (
          <li key={c.page}>
            <a href={c.page} target="_blank" rel="noopener">
              {c.title}
            </a>
            , {c.author}, {c.licenceUrl ? <a href={c.licenceUrl} target="_blank" rel="noopener">{c.licence}</a> : c.licence}
          </li>
        ))}
      </ul>
    </section>
    </>
  );
}
