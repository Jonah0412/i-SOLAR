// The parts of the home page that introduce the company beyond solar.
import React from "react";
import { useSite, type Key } from "../i18n";
import { products, projects } from "../catalogue";
import type { StaticId } from "../routes";
import { Band, Tag, useEnquiry } from "../inner/blocks";
import { Cards } from "../inner/Products";
import { ProjectCards } from "../inner/Projects";

/** Who we are, and the three things we do, in order of weight. */
export function Intro() {
  const { t, href } = useSite();
  const three: [Key, Key, StaticId][] = [
    ["v.solar.h", "v.p1", "solutions"],
    ["v.ei.h", "v.p2", "energy"],
    ["v.pri.green", "v.p3", "green"],
  ];
  return (
    <Band title="v.who.h" text="v.who.text">
      <ol className="priorities" data-reveal="rise">
        {three.map(([head, text, to]) => (
          <li key={head}>
            <a href={href(to)}>
              <strong>{t(head)}</strong>
              <span>{t(text)}</span>
            </a>
          </li>
        ))}
      </ol>
    </Band>
  );
}

export function EnergyHead() {
  const { t, href } = useSite();
  const enquiry = useEnquiry();
  return (
    <Band title="v.ei.h" text="v.ei.text" tag="demo">
      <p>{t("v.ems.text")}</p>
      <p className="actions">
        <a className="button primary" href={href("energy")}>
          {t("v.ei.more")}
        </a>
        <a className="button" href={enquiry("demo")}>
          {t("cta.demoAsk")}
        </a>
      </p>
    </Band>
  );
}

export function Green() {
  const { t, href } = useSite();
  return (
    <Band title="v.green.h" text="v.green.text" tag="partners" dark>
      <ul className="list">
        {([1, 2, 3, 4] as const).map((n) => (
          <li key={n}>{t(`v.gr.c${n}`)}</li>
        ))}
      </ul>
      <p className="actions">
        <a className="button primary" href={href("green")}>
          {t("v.green.more")}
        </a>
      </p>
    </Band>
  );
}

export function Player() {
  const { t, href, app } = useSite();
  return (
    <Band title="v.pl.h" text="v.pl.text" tag="demo">
      <p className="actions">
        <a className="button primary" href={app}>
          {t("cta.demoTry")}
        </a>
        <a className="button" href={href("player")}>
          {t("v.pl.more")}
        </a>
      </p>
    </Band>
  );
}

/** A way in for each kind of visitor. */
export function Customers() {
  const { t, href } = useSite();
  const routes: [Key, Key, StaticId][] = [
    ["v.route.home", "v.route.homeT", "solutions-home"],
    ["v.route.biz", "v.route.bizT", "solutions-company"],
    ["v.route.fac", "v.route.facT", "solutions-factory"],
    ["v.route.par", "v.route.parT", "partners"],
  ];
  return (
    <Band title="v.routes.h">
      <ul className="routes" data-reveal="rise">
        {routes.map(([head, text, to]) => (
          <li key={head}>
            <a href={href(to)}>
              <strong>{t(head)}</strong>
              <span>{t(text)}</span>
            </a>
          </li>
        ))}
      </ul>
    </Band>
  );
}

export function Featured() {
  const { t, href } = useSite();
  return (
    <Band title="v.feat.h" text="v.feat.text">
      <p>
        <Tag kind="sample" />
      </p>
      <Cards list={products.filter((p) => p.featured).slice(0, 6)} />
      <p className="actions">
        <a className="button" href={href("products")}>
          {t("v.feat.more")}
        </a>
      </p>
    </Band>
  );
}

export function ProjectsStrip() {
  const { t, href } = useSite();
  const done = projects.filter((p) => p.kind === "completed");
  return (
    <Band title="v.proj.h">
      {!done.length && <p className="empty">{t("v.proj.none")}</p>}
      <ProjectCards list={[...done, ...projects.filter((p) => p.kind === "demonstration")].slice(0, 3)} />
      <p className="actions">
        <a className="button" href={href("projects")}>
          {t("v.proj.more")}
        </a>
      </p>
    </Band>
  );
}
