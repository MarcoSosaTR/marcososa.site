import { useTranslation } from 'react-i18next';
import { lazy, Suspense, useEffect, useRef } from "react";
import type { Article } from "../types/article";
import { LanguageSwitch } from './LanguageSwitch';
import { socialProfiles } from '../data/contact';
import { Tags } from "./Editorial";
import "./story.css";

const CodeSamples = lazy(() => import("./CodeSamples"));
const demos = {
  "todo-query": lazy(() => import("./TodoDemo")),
  "form-comparison": lazy(() => import("./FormComparison")),
};

export function ArticleDialog({
  article,
  onClose,
  author,
  edition,
  contact,
}: {
  article: Article | null;
  onClose: () => void;
  author: string;
  edition: string;
  contact?: { email: string; phone: string };
}) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const Demo = article?.demoId && demos[article.demoId];
  useEffect(() => {
    if (article && !dialog.current?.open) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    }
    else if (!article) dialog.current?.close();
  }, [article]);
  return (
    <dialog
      ref={dialog}
      className={article?.chapters?.length || Demo ? "long-story" : undefined}
      aria-labelledby="article-title"
      onCancel={() => onClose()}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialog-content py-7.5 px-7.5 mobile:py-5.5 mobile:px-5.5">
        <div className="story-bar flex justify-between items-center gap-4">
          <span className="eyebrow">Le Dev Gazette / {article?.category}</span>
          {article?.slug && <LanguageSwitch />}
          <button
            className="close-button"
            onClick={() => onClose()}
            aria-label={t("Close article")}
          >
            ×
          </button>
        </div>
        <h2 id="article-title">{article?.title}</h2>
        <p className="dialog-summary">{article?.summary}</p>
        {article?.image && (
          <img
            src={article.image.src}
            alt={article.image.alt}
            className="mx-auto my-5 max-h-80 max-w-full object-contain"
          />
        )}
        {article && <Tags items={article.tags} />}
        {(article?.demoUrl || article?.githubUrl || article?.slug) && <div className="story-links">
          {article.demoUrl && <a href={article.demoUrl} target="_blank" rel="noreferrer">{t("Live demo ↗")}</a>}
          {article.githubUrl && <a href={article.githubUrl} target="_blank" rel="noreferrer">GitHub ↗</a>}
          {article.slug && <a href={'#article/' + article.slug} target="_blank" rel="noreferrer">{t("Permalink ↗")}</a>}
        </div>}
        <div className="article-body">
          {article?.byline && <p className="italic">{article.byline}</p>}
          {article?.body.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
          {contact && <div className="story-links contact-links">
            {contact.email && <a href={'mailto:' + contact.email}>{contact.email}</a>}
            {contact.phone && <a href={'tel:' + contact.phone.replace(/[^+0-9]/g, '')}>{contact.phone}</a>}
            {socialProfiles.map(({name, url}) => <a key={name} href={url} target="_blank" rel="noreferrer">{name} ↗</a>)}
          </div>}
          {Demo && <Suspense fallback={<p>{t("Loading demo…")}</p>}><Demo /></Suspense>}
          {article?.chapters?.map((chapter, index) => <section key={index} className="story-chapter">
            <h3>{chapter.title}</h3>
            {chapter.body.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
            {!!chapter.bullets?.length && <ul>{chapter.bullets.map((point, i) => <li key={i}>{point}</li>)}</ul>}
            {!!chapter.codeExamples?.length && <Suspense fallback={<p>{t("Loading code…")}</p>}>
              <CodeSamples examples={chapter.codeExamples} />
            </Suspense>}
          </section>)}
        </div>
        <div className="dialog-byline mt-7 pt-3 flex justify-between gap-5 phone:flex-col phone:gap-2">
          {author.toUpperCase()} <span>{edition}</span>
        </div>
      </div>
    </dialog>
  );
}
