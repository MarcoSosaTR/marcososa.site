import { useTranslation } from 'react-i18next';
import type { IntroSection, Profile } from "../types/content";
import { DeveloperPortrait } from "./DeveloperPortrait";
import { DadJoke } from "./DadJoke";
export function Introduction({ section, profile }: { section: IntroSection; profile: Profile }) {
  const { t } = useTranslation();
  const work = profile.sections.find(item => item.enabled && item.type === 'projects');
  return (
    <section
      className="intro grid grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)] gap-9 pt-11.25 px-0 pb-10.5 items-center wide:gap-10 wide:pt-12.5 wide:pb-12 tablet:grid-cols-1 tablet:gap-8.75 mobile:grid-cols-1 mobile:gap-6.75 mobile:py-7.5 mobile:px-0"
      id={section.id}
      aria-labelledby={`${section.id}-title`}
    >
      <div className="intro-main">
        <div className="eyebrow">
          <span className="red-line" /> {section.subtitle}{" "}
          <span className="red-line" />
        </div>
        <h2
          id={`${section.id}-title`}
          className="my-4 font-display text-balance text-[28px] font-bold tracking-[-1.7px] sm:text-4xl md:text-5xl lg:text-6xl leading-[1.13] lg:leading-14 uppercase"
        >
          {section.headline}
          <span className="red-text">.</span>
        </h2>
        <div className="intro-story flow-root">
          <DeveloperPortrait name={profile.identity.name} role={profile.name} />
          {section.paragraphs.map((paragraph) => (
            <p
              key={paragraph.id}
              className={`pb-3 leading-5${paragraph.dropCap ? " drop-cap" : ""}`}
            >
              {paragraph.content.map((segment, index) =>
                segment.bold ? (
                  <strong key={index}>{segment.text}</strong>
                ) : (
                  segment.text
                ),
              )}
            </p>
          ))}
          {work && <a className="primary-button" href={`#${work.id}`}>
            {t("Explore my work")} <span>↓</span>
          </a>}
          <span className="intro-footnote">
            {section.footnote}
          </span>
        </div>
      </div>
      <div className="editor-sidebar grid min-w-0 grid-cols-1 items-start gap-6 tablet:grid-cols-2 narrow:grid-cols-1">
        <aside className="editor-note">
          <div className="note-top flex justify-between items-center">
            <span>{t("A NOTE FROM THE DEVELOPER")}</span>
            <span aria-hidden="true">✳</span>
          </div>
          <h3 className="whitespace-pre-line">{section.noteTitle}</h3>
          {section.noteParagraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
          <div className="signature my-3.5 mx-0 flex items-center justify-between mobile:my-3">
            {profile.identity.name} <span aria-hidden="true">↗</span>
          </div>
          <div className="note-bottom">
            {section.noteFooter}
          </div>
        </aside>
        {section.showDadJoke && <DadJoke />}
      </div>
    </section>
  );
}
