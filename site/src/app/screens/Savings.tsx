import React, { useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { useAccount, useApp, useStored, Count } from "../ctx";
import { months, payback, sum } from "../data";
import { Bar, Card } from "../ui";
import { Columns } from "../charts";

type BillFile = { name: string; size: number; date: string };

export default function Savings() {
  const account = useAccount();
  const { t, num, rm, day, monthName } = useApp();
  const { profile } = account;
  const all = months(account);
  const back = payback(account);
  const [tnb, setTnb] = useStored(`isolar.app.${profile.id}.tnb`, "");
  const [file, setFile] = useStored<BillFile | null>(`isolar.app.${profile.id}.bill`, null);
  const [amount, setAmount] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const last = all.slice(-2)[0];
  const expected = Math.max(0, profile.bill - last.saved);
  const paid = Number(amount);

  function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const good = (/^image\/|^application\/pdf$/.test(f.type) || /\.(pdf|jpe?g|png|heic)$/i.test(f.name)) && f.size <= 10_000_000;
    setWrong(!good);
    if (!good) return;
    setFile({ name: f.name, size: f.size, date: account.date });
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
  }

  return (
    <div className="grid">
      <Card className="big-stat span-5 sky">
        <h2>{t("sv.total")}</h2>
        <p className="figure">
          <Count value={back.saved} format={rm} />
        </p>
        <p className="under">{t("sv.since", { date: day(profile.installed) })}</p>
      </Card>
      <Card title={t("ov.payback")} className="span-7">
        <p className="mid">{t("sv.of", { share: num(back.share * 100), price: rm(profile.price) })}</p>
        <Bar share={back.share} label={t("ov.payback")} />
        <p className="under">{t("sv.left", { left: rm(profile.price - back.saved), years: num(back.yearsLeft, 1) })}</p>
      </Card>

      <Card title={t("sv.history")} className="span-12">
        <Columns label={t("sv.history")} x={all.map((m) => monthName(m.month))} full={all.map((m) => monthName(m.month, true))} series={[{ name: t("sv.saved"), colour: "gen", values: all.map((m) => m.saved) }]} unit={rm} />
        <p className="hint">{t("sv.historyNote", { days: num(all[all.length - 1].days) })}</p>
      </Card>

      <Card title={t("sv.tnb")} className="span-12 tnb">
        <p>{t("sv.tnbText")}</p>
        <div className="two">
          <label>
            {t("sv.account")}
            <input inputMode="numeric" value={tnb} maxLength={14} onChange={(e) => setTnb(e.target.value.replace(/\D/g, ""))} />
          </label>
          <label>
            {t("sv.amount")}
            <input inputMode="decimal" value={amount} maxLength={9} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} />
          </label>
        </div>
        <div className="upload">
          <label className="button">
            <Upload size={18} aria-hidden="true" />
            {t("sv.upload")}
            <input type="file" accept="application/pdf,image/*" onChange={choose} />
          </label>
          {file && (
            <p className="file">
              <FileText size={18} aria-hidden="true" />
              <span>
                {file.name} · {num(file.size / 1024)} KB
              </span>
              <button type="button" aria-label={t("sv.remove")} onClick={() => (setFile(null), setPreview(null))}>
                <X size={18} aria-hidden="true" />
              </button>
            </p>
          )}
        </div>
        {preview && <img className="preview" src={preview} alt={t("sv.preview")} />}
        {wrong && (
          <p className="error" role="alert">
            {t("sv.e.file")}
          </p>
        )}
        {paid > 0 && (
          <p className="verdict" role="status">
            {t("sv.compare", { paid: rm(paid), expected: rm(expected), before: rm(profile.bill) })}{" "}
            <strong>{t(paid < expected * 0.5 ? "sv.lower" : paid <= expected * 1.15 ? "sv.inLine" : "sv.higher")}</strong>
          </p>
        )}
        <p className="hint">{t("sv.private")}</p>
      </Card>
    </div>
  );
}
