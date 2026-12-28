import React, { useMemo, useState } from "react";
import { ArrowLeft, Copy, Gauge, MessageCircle, Plus } from "lucide-react";
import { AccountContext, useApp, type Key } from "../ctx";
import { Card, Facts } from "../ui";
import { segmentKey, useStaff } from "./ctx";
import { JobList } from "./Bookings";
import { access, may, whatsappNumber, type Customer, type Login, type Status } from "./store";
import { client } from "./server";
import { isPhone } from "../screens/Settings";
import type { Segment } from "../../../../src/savings";
import { accountFor } from "../data";
import Ems from "../screens/Ems";

const statuses: Status[] = ["active", "installing", "quoted"];
const segments: Segment[] = ["Home", "Business", "Factory"];

function Invite({ customer, login }: { customer: Customer; login: Login }) {
  const { t, lang } = useApp();
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}${location.pathname}?invite=${login.user}&lang=${lang}`;
  const message = t("sf.inviteMessage", { name: customer.name, link, user: login.user, password: login.password });
  return (
    <div className="invite">
      <Facts
        rows={[
          [t("li.user"), login.user],
          [t("li.password"), login.password],
        ]}
      />
      <pre>{message}</pre>
      <p className="job-actions">
        <a className="button small primary" href={`https://wa.me/${whatsappNumber(customer.phone)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener">
          <MessageCircle size={16} aria-hidden="true" />
          {t("sf.sendInvite")}
        </a>
        <button type="button" className="button small" onClick={() => navigator.clipboard?.writeText(message).then(() => setCopied(true))}>
          <Copy size={16} aria-hidden="true" />
          {t(copied ? "sf.copied" : "sf.copy")}
        </button>
      </p>
      <p className="hint">{t(client ? "sf.inviteServer" : "sf.inviteNote")}</p>
    </div>
  );
}

function NewCustomer({ quoteId }: { quoteId?: string }) {
  const { data, actions, run } = useStaff();
  const { t } = useApp();
  const [busy, setBusy] = useState(false);
  const quote = data.allQuotes.find((q) => q.id === quoteId);
  const [name, setName] = useState(quote?.name ?? "");
  const [phone, setPhone] = useState(quote?.phone ?? "");
  const [segment, setSegment] = useState<Segment>(quote?.type === "company" ? "Business" : quote?.type === "factory" ? "Factory" : "Home");
  const [area, setArea] = useState(quote?.area ?? "");
  // Carried over from what they asked for on the website.
  const [kwp, setKwp] = useState(/([\d.]+)\s*kWp/i.exec(`${quote?.system ?? ""} ${quote?.message ?? ""}`)?.[1] ?? "");
  const [ems, setEms] = useState(!!quote?.ems);
  const [address, setAddress] = useState("");
  const [error, setError] = useState<Key | null>(null);
  const [made, setMade] = useState<{ customer: Customer; login: Login } | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !area.trim()) return setError("sf.e.customer");
    if (!isPhone(phone)) return setError("st.e.phone");
    if (data.customers.some((c) => c.status !== "quoted" && whatsappNumber(c.phone) === whatsappNumber(phone))) return setError("sf.e.phoneTaken");
    // "9,6" is nine point six; "1,200" is twelve hundred.
    const size = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(kwp) ? kwp.replace(/,/g, "") : kwp.replace(",", ".");
    if (size.trim() && !(Number(size) > 0)) return setError("sf.e.size");
    setError(null);
    setBusy(true);
    const result = await run(() => actions.addCustomer({ name: name.trim(), segment, area: area.trim(), phone: phone.trim(), kwp: Number(size) || 0, ems: segment !== "Home" && ems, address: address.trim() }));
    setBusy(false);
    if (result) setMade(result);
  }

  if (made)
    return (
      <Card title={t("sf.created", { name: made.customer.name })} className="span-12">
        <Invite {...made} />
        <a className="button small" href="#/customers">
          {t("sf.backToList")}
        </a>
      </Card>
    );
  return (
    <Card title={t("sf.newCustomer")} className="span-12">
      <form onSubmit={create} noValidate>
        <div className="two">
          <label>
            {t("st.name")}
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            {t("li.phoneLabel")}
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <label>
            {t("sf.type")}
            <select value={segment} onChange={(e) => setSegment(e.target.value as Segment)}>
              {segments.map((s) => (
                <option key={s} value={s}>
                  {t(segmentKey[s])}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("sf.area")}
            <input value={area} onChange={(e) => setArea(e.target.value)} />
          </label>
          <label>
            {t("sf.size")}
            <input inputMode="decimal" value={kwp} onChange={(e) => (setKwp(e.target.value), setError(null))} />
          </label>
          <label>
            {t("sf.address")}
            <input value={address} onChange={(e) => setAddress(e.target.value)} />
          </label>
        </div>
        {segment !== "Home" && (
          <label className="agree">
            <input type="checkbox" checked={ems} onChange={(e) => setEms(e.target.checked)} />
            <span>{t("sf.emsAdd")}</span>
          </label>
        )}
        {error && (
          <p className="error" role="alert">
            {t(error)}
          </p>
        )}
        <p className="job-actions">
          <button type="submit" className="button primary" disabled={busy}>
            {t("sf.create")}
          </button>
          <a className="link" href="#/customers">
            {t("mt.cancel")}
          </a>
        </p>
      </form>
    </Card>
  );
}

/** Put right what was typed wrong, or what has changed since. */
function Edit({ customer }: { customer: Customer }) {
  const { actions, run, data } = useStaff();
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", area: "", address: "", kwp: "", ems: false });
  const [error, setError] = useState<Key | null>(null);
  const start = () => {
    setForm({ name: customer.name, phone: customer.phone, area: customer.area, address: customer.address ?? "", kwp: customer.kwp ? String(customer.kwp) : "", ems: !!customer.ems });
    setError(null);
    setOpen(true);
  };
  const field = (key: "name" | "phone" | "area" | "address" | "kwp", label: Key) => (
    <label>
      {t(label)}
      <input value={form[key]} onChange={(e) => (setForm({ ...form, [key]: e.target.value }), setError(null))} />
    </label>
  );
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const size = form.kwp.trim().replace(",", ".");
    if (!form.name.trim() || !form.area.trim()) return setError("sf.e.customer");
    if (!isPhone(form.phone)) return setError("st.e.phone");
    if (data.customers.some((c) => c.id !== customer.id && c.status !== "quoted" && whatsappNumber(c.phone) === whatsappNumber(form.phone))) return setError("sf.e.phoneTaken");
    if (size && !(Number(size) > 0)) return setError("sf.e.size");
    await run(() => actions.editCustomer!(customer, { name: form.name.trim(), phone: form.phone.trim(), area: form.area.trim(), address: form.address.trim(), kwp: Number(size) || 0, ems: customer.segment !== "Home" && form.ems }));
    setOpen(false);
  }
  if (!open)
    return (
      <p>
        <button type="button" className="button small" onClick={start}>
          {t("sf.edit")}
        </button>
      </p>
    );
  return (
    <form onSubmit={save} noValidate>
      {field("name", "st.name")}
      {field("phone", "li.phoneLabel")}
      {field("area", "sf.area")}
      {field("address", "sf.address")}
      {field("kwp", "sf.size")}
      {customer.segment !== "Home" && (
        <label className="agree">
          <input type="checkbox" checked={form.ems} onChange={(e) => setForm({ ...form, ems: e.target.checked })} />
          <span>{t("sf.emsAdd")}</span>
        </label>
      )}
      {error && (
        <p className="error" role="alert">
          {t(error)}
        </p>
      )}
      <p className="job-actions">
        <button type="submit" className="button small primary">
          {t("st.save")}
        </button>
        <button type="button" className="link" onClick={() => setOpen(false)}>
          {t("mt.cancel")}
        </button>
      </p>
    </form>
  );
}

function Detail({ customer }: { customer: Customer }) {
  const { me, data, actions, run } = useStaff();
  const { t, num, day } = useApp();
  const [fresh, setFresh] = useState<Login | null>(null);
  const [busy, setBusy] = useState(false);
  // The demo remembers its passwords; a server never does, it can only make another.
  const login = fresh ?? (customer.password ? { user: customer.id, password: customer.password } : null);
  const signIns = may.addCustomer(me.role) && (!!client || !!login);
  async function reset() {
    setBusy(true);
    const made = await run(() => actions.newPassword(customer));
    setBusy(false);
    if (made) setFresh(made);
  }
  const jobs = data.allJobs.filter((j) => j.customer === customer.id);
  const alerts = data.allAlerts.filter((a) => a.customer === customer.id && !a.handled);
  return (
    <div className="grid">
      <div className="span-12">
        <a className="back" href="#/customers">
          <ArrowLeft size={18} aria-hidden="true" />
          {t("sf.backToList")}
        </a>
      </div>
      <Card title={customer.name} className="span-6" extra={<span className={`chip ${customer.status === "active" ? "good" : ""}`}>{t(`sf.status.${customer.status}` as Key)}</span>}>
        <Facts
          rows={[
            [t("sf.type"), t(segmentKey[customer.segment])],
            [t("sf.area"), customer.area],
            [t("li.phoneLabel"), customer.phone],
            ...(customer.address ? ([[t("sf.address"), customer.address]] as [string, string][]) : []),
            [t("sf.size"), customer.kwp ? `${num(customer.kwp, customer.kwp % 1 ? 1 : 0)} kWp` : t("pp.tbc")],
            ...(customer.segment !== "Home" ? ([[t("nav.ems"), t(customer.ems ? "sf.emsOn" : "sf.emsOff")]] as [string, string][]) : []),
          ]}
        />
        <p className="job-actions">
          <a className="button small" href={`https://wa.me/${whatsappNumber(customer.phone)}`} target="_blank" rel="noopener">
            <MessageCircle size={16} aria-hidden="true" />
            WhatsApp
          </a>
          {customer.segment !== "Home" && (
            <a className="button small primary" href={`#/customers/${customer.id}/ems`}>
              <Gauge size={16} aria-hidden="true" />
              {t("ems.open")}
            </a>
          )}
          {access[me.role].includes("bookings") && may.plan(me.role) && (
            <a className="button small" href={`#/bookings/${customer.id}`}>
              {t("sf.bookVisit")}
            </a>
          )}
        </p>
        {actions.editCustomer && (may.addCustomer(me.role) || may.control(me.role)) && <Edit customer={customer} />}
      </Card>
      {signIns && (
        <Card title={t("sf.login.details")} className="span-6">
          {login ? (
            <Invite customer={customer} login={login} />
          ) : (
            <>
              <p className="hint">{t("sf.resetNote")}</p>
              <button type="button" className="button small" disabled={busy} onClick={reset}>
                {t("sf.reset")}
              </button>
            </>
          )}
        </Card>
      )}
      {(!signIns || !!client) && (
        <Card title={t("nav.alerts")} className="span-6">
          {alerts.length ? (
            <ul className="list">
              {alerts.map((a) => (
                <li key={a.id}>
                  <p>
                    <strong>{t(`al.${a.type}` as Key)}</strong>
                    <span>{day(a.date)}</span>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hint">{t("sf.noAlerts")}</p>
          )}
        </Card>
      )}
      {access[me.role].includes("bookings") && (
        <Card title={t("sf.nav.bookings")} className="span-12">
          <JobList jobs={jobs} />
        </Card>
      )}
    </div>
  );
}

/** The same EMS screen the customer has, opened from their record. */
function CustomerEms({ customer }: { customer: Customer }) {
  const { me } = useStaff();
  const { t } = useApp();
  const account = useMemo(() => accountFor(customer), [customer]);
  return (
    <>
      <a className="back" href={`#/customers/${customer.id}`}>
        <ArrowLeft size={18} aria-hidden="true" />
        {customer.name}
      </a>
      {customer.ems ? (
        <AccountContext.Provider value={account}>
          <Ems actor={{ name: `${me.name} (i-Solar)`, may: may.control(me.role), staff: true }} />
        </AccountContext.Provider>
      ) : (
        <p className="hint">{t("ems.notActiveStaff")}</p>
      )}
    </>
  );
}

export default function Customers({ open, view }: { open?: string; view?: string }) {
  const { me, data } = useStaff();
  const { t, num } = useApp();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [area, setArea] = useState("");
  const [ems, setEms] = useState("");

  if (open?.startsWith("new") && may.addCustomer(me.role))
    return (
      <div className="grid">
        {/* "new" or "new-<quotation id>"; database ids have dashes of their own. */}
        <NewCustomer key={open} quoteId={open.slice("new-".length)} />
      </div>
    );
  const picked = data.customers.find((c) => c.id === open);
  // Home systems have no EMS; their address shows the record.
  if (picked) return view === "ems" && picked.segment !== "Home" ? <CustomerEms customer={picked} /> : <Detail customer={picked} />;

  const areas = [...new Set(data.customers.map((c) => c.area))].sort();
  const wanted = search.trim().toLowerCase();
  // A phone number typed without its spaces and dashes still finds its owner.
  const digits = /^[\d\s+-]{3,}$/.test(wanted) ? wanted.replace(/\D/g, "") : "";
  const found = data.customers.filter(
    (c) =>
      (!type || c.segment === type) &&
      (!status || c.status === status) &&
      (!area || c.area === area) &&
      (!ems || (c.segment !== "Home" && !!c.ems === (ems === "on"))) &&
      ((c.name + " " + c.phone).toLowerCase().includes(wanted) || (!!digits && c.phone.replace(/\D/g, "").includes(digits))),
  );
  const select = (label: Key, value: string, set: (v: string) => void, options: [string, string][]) => (
    <label>
      {t(label)}
      <select value={value} onChange={(e) => set(e.target.value)}>
        <option value="">{t("en.all")}</option>
        {options.map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="grid">
      <Card className="span-12">
        <div className="filter-row">
          <label className="search">
            {t("sf.search")}
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          {select("sf.type", type, setType, segments.map((s) => [s, t(segmentKey[s])]))}
          {select("st.status", status, setStatus, statuses.map((s) => [s, t(`sf.status.${s}` as Key)]))}
          {select("sf.area", area, setArea, areas.map((a) => [a, a]))}
          {select("nav.ems", ems, setEms, [["on", t("sf.emsOn")], ["off", t("sf.emsOff")]])}
        </div>
      </Card>
      <Card title={t("sf.count", { n: found.length })} className="span-12" extra={may.addCustomer(me.role) && (
        <a className="button small primary" href="#/customers/new">
          <Plus size={16} aria-hidden="true" />
          {t("sf.newCustomer")}
        </a>
      )}>
        <ul className="records">
          {found.map((c) => (
            <li key={c.id}>
              <a href={`#/customers/${c.id}`}>
                <span>
                  <strong>{c.name}</strong>
                  <small>
                    {t(segmentKey[c.segment])} · {c.area}
                    {c.kwp ? ` · ${num(c.kwp, c.kwp % 1 ? 1 : 0)} kWp` : ""}
                  </small>
                </span>
                <span className={`chip ${c.status === "active" ? "good" : ""}`}>{t(`sf.status.${c.status}` as Key)}</span>
              </a>
            </li>
          ))}
        </ul>
        {!found.length && <p className="hint">{t("sf.noneFound")}</p>}
      </Card>
    </div>
  );
}
