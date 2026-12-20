import { useTranslation } from 'react-i18next';
import type { Article, ArticleOpener } from "../types/article";

export function NewspaperArticle({
  article,
  className,
  onOpen,
}: {
  article: Article;
  className: string;
  onOpen: ArticleOpener;
}) {
  const { t } = useTranslation();
  return (
    <article className={`${className} newspaper-story`}>
      <header>
        <div className="newspaper-kicker">
          {article.category}{article.kind === "news" && ' · ' + t('Satire')}
        </div>
        <h3 className="newspaper-headline" style={{ fontSize: article.titleSize }}>
          {article.title}
        </h3>
        <p className="newspaper-deck">{article.summary}</p>
      </header>
      <div className="newspaper-copy">
        {article.image && (
          <img
            className="newspaper-portrait"
            src={article.image.src}
            alt={article.image.alt}
            loading="lazy"
          />
        )}
        {article.byline && <p className="italic">{article.byline}</p>}
        {article.body.map((paragraph, index) => (
          <p className={index > 0 ? "hidden lg:block" : undefined} key={`${index}-${paragraph}`}>{paragraph}</p>
        ))}
      </div>
      <button className="text-link mt-3 underline underline-offset-4 lg:hidden" onClick={() => onOpen(article)}>
        {t("Read the full story")}
      </button>
    </article>
  );
}
