import React, { useEffect } from "react";
import { CalendarCheck, FileText, Sparkles, TrendingDown, WifiOff } from "lucide-react";
import { useAccount, useApp, useStored, type Key } from "../ctx";
import { Card } from "../ui";

const icons = { low: TrendingDown, offline: WifiOff, cleaning: Sparkles, confirmed: CalendarCheck, summary: FileText };

export default function Alerts({ read, onRead }: { read: string[]; onRead: (ids: string[]) => void }) {
  const account = useAccount();
  const { t, day, siteName } = useApp();
  // The numbers and switches as last saved in Settings.
  const [numbers] = useStored(`isolar.app.${account.profile.id}.numbers`, account.profile.whatsapp);
  const [off] = useStored<string[]>(`isolar.app.${account.profile.id}.off`, []);
  const unread = account.alerts.filter((a) => !read.includes(a.id));
  // Opening the list is reading it; the marks stay until the next visit.
  const first = React.useRef(unread.map((a) => a.id));
  useEffect(() => {
    if (unread.length) onRead(account.alerts.map((a) => a.id));
  }, [account.profile.id]);
  const site = (id?: string) => {
    const found = account.profile.sites.find((s) => s.id === id);
    return found ? siteName(found) : "";
  };
  return (
    <div className="grid">
      <Card title={t("nav.alerts")} className="span-8" extra={<span className="chip">{t("x.sample")}</span>}>
        <ul className="alerts">
          {account.alerts.map((a) => {
            const Icon = icons[a.type];
            return (
              <li key={a.id} className={first.current.includes(a.id) ? "new" : ""}>
                <Icon aria-hidden="true" />
                <div>
                  <p>
                    <strong>{t(`al.${a.type}` as Key)}</strong>
                    {first.current.includes(a.id) && <span className="chip good">{t("al.new")}</span>}
                  </p>
                  <p>{t(`al.${a.type}.text` as Key, { site: site(a.site) })}</p>
                  <p className="hint">
                    {day(a.date)}
                    {off.includes(a.type) ? "" : ` · ${t("al.sent")}`}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card title={t("al.to")} className="span-4">
        <ul className="numbers">
          {numbers.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        <p className="hint">{t("al.demo")}</p>
        <a className="button" href="#/settings">
          {t("al.change")}
        </a>
      </Card>
    </div>
  );
}
