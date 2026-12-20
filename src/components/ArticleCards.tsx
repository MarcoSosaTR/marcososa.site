import { useTranslation } from 'react-i18next';
import type { Article, ArticleOpener } from "../types/article";
import { Arrow, Tags } from "./Editorial";
import { NewspaperArticle } from "./NewspaperArticle";

export function ProjectCard({
  project,
  index: i,
  onOpen,
}: {
  project: Article;
  index: number;
  onOpen: ArticleOpener;
}) {
  const { t } = useTranslation();
  if (project.layout === "newspaper") {
    return <NewspaperArticle article={project} className="project-card" onOpen={onOpen} />;
  }
  return (
    <article className="project-card">
      {project.image && <div className="preview-wrap relative">
        {i === 0 && <span className="main-event">{t("★ THE MAIN EVENT")}</span>}
        <div className="project-preview flex justify-center bg-[#d8cfb9]">
          <img
            src={project.image.src}
            alt={project.image.alt}
            className="h-full w-full object-cover object-top"
            loading="lazy"
          />
        </div>
      </div>}
      <div className="project-meta flex justify-between items-center mt-4.5 mx-0 mb-2.25">
        <span>{project.category}</span>
        <span className="status flex items-center gap-1.25 py-0.75 px-1.25">
          <i /> {t(project.kind === "news" ? "Satire" : (project.status || "Concept")).toUpperCase()}
        </span>
      </div>
      <h3 style={project.titleSize ? { fontSize: project.titleSize } : undefined}>
        <button onClick={() => onOpen(project)}>{project.title}</button>
      </h3>
      <p>{project.summary}</p>
      <Tags items={project.tags} />
      <div className="project-links flex gap-4.75 mt-4.25 pt-3">
        <button className="details-link" onClick={() => onOpen(project)}>
          {project.kind === "news" ? t("Read the story") : t("View project")} <Arrow />
        </button>
        {project.demoUrl && <a href={project.demoUrl} target="_blank" rel="noreferrer">{t("Live demo")} <Arrow /></a>}
        {project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noreferrer">GitHub <Arrow /></a>}
      </div>
    </article>
  );
}

export function ReportCard({
  report,
  index: i,
  onOpen,
}: {
  report: Article;
  index: number;
  onOpen: ArticleOpener;
}) {
  const { t } = useTranslation();
  if (report.layout === "newspaper") {
    return <NewspaperArticle article={report} className="report-card" onOpen={onOpen} />;
  }
  return (
    <article className="report-card flex gap-4">
      <div
        className="report-icon w-10.5 h-10.75 shrink-0 grid"
        aria-hidden="true"
      >
        {i === 0 ? "⌘" : "↗"}
      </div>
      <div>
        <div className="eyebrow">{report.category}</div>
        <h3>
          <button onClick={() => onOpen(report)}>{report.title}</button>
        </h3>
        <p>{report.summary}</p>
        <Tags items={report.tags} />
        <button
          className="text-link report-link"
          onClick={() => onOpen(report)}
        >
          {t("Read the report")} <Arrow />
        </button>
      </div>
    </article>
  );
}

export function TechnicalNoteCard({
  note,
  number,
  onOpen,
}: {
  note: Article;
  number: number;
  onOpen: ArticleOpener;
}) {
  const { t } = useTranslation();
  if (note.layout === "newspaper") {
    return <NewspaperArticle article={note} className="code-note" onOpen={onOpen} />;
  }
  return (
    <article className="code-note">
      <div className="flex justify-between items-center">
        <span className="code-symbol" aria-hidden="true">
          {"</>"}
        </span>
        <span className="eyebrow">
          {t("NOTE")} {String(number).padStart(3, "0")} · {t("PUBLISHED")}
        </span>
      </div>
      <h3>
        <button onClick={() => onOpen(note)}>{note.title}</button>
      </h3>
      <p>{note.summary}</p>
      <div className="note-card-bottom flex justify-between items-center mt-4">
        <span>
          {note.tags[0]} <span className="muted">/ {note.demoId ? t("INTERACTIVE") : t("QUICK READ")}</span>
        </span>
        <button aria-label={t("Read {{title}}", { title: note.title })} onClick={() => onOpen(note)}>
          <Arrow />
        </button>
      </div>
    </article>
  );
}
