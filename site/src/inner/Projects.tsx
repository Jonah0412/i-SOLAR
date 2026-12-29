// Projects: completed work when there is any, and labelled demonstrations.
import React from "react";
import { useSite } from "../i18n";
import { file, projects, say, type Project } from "../catalogue";
import { End } from "../home/Sections";
import { PageHero } from "./parts";
import { Band, Tag, useEnquiry } from "./blocks";

export function ProjectCards({ list }: { list: Project[] }) {
  const { t, href, app, asset, lang } = useSite();
  const to = (link: Project["link"]) => (link === "app" ? app : link === "ems3d" ? asset("factory/index.html") : link === "calculator" ? href("calculator") : "");
  return (
    <ul className="cards">
      {list.map((p) => {
        const inside = (
          <>
            {p.image && (
              <figure>
                <img src={asset(file(p.image))} alt="" loading="lazy" />
                {p.kind === "demonstration" && <em>{t("h.illus")}</em>}
              </figure>
            )}
            {p.kind === "demonstration" && <Tag kind="demo" />}
            <strong>{say(p.title, lang)}</strong>
            <span>{say(p.summary, lang)}</span>
          </>
        );
        return (
          <li key={p.id}>
            {p.link ? (
              <a href={to(p.link)}>
                {inside}
                <span className="go">{t("v.pj.open")}</span>
              </a>
            ) : (
              <div>{inside}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Projects() {
  const { t } = useSite();
  const enquiry = useEnquiry();
  const done = projects.filter((p) => p.kind === "completed");
  return (
    <>
      <PageHero title={t("nav.projects")} lead={t("page.projects")} />
      <Band title="v.pj.done">
        {done.length ? <ProjectCards list={done} /> : <p className="empty">{t("v.pj.empty")}</p>}
        <p className="actions">
          <a className="button primary" href={enquiry("commercial")}>
            {t("v.pj.ask")}
          </a>
        </p>
      </Band>
      <Band title="v.pj.demos">
        <ProjectCards list={projects.filter((p) => p.kind === "demonstration")} />
      </Band>
      <End />
    </>
  );
}
