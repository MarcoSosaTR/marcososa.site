import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import type { ArticleOpener } from '../types/article';
import { Experience } from './Experience';
import type { Course, CollectionSection, ContentSection as Section, Profile } from '../types/content';
import { createCollection } from '../content/collections';
import { ProjectCard, ReportCard, TechnicalNoteCard } from './ArticleCards';
import { SectionHeading } from './Editorial';
import { Introduction } from './Introduction';
import { ContactSection } from './ContactSection';
import { Crossword } from './Crossword';

function Collection({ section, number, onOpen }: { section: CollectionSection; number: string; onOpen: ArticleOpener }) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState(0);
  const { type, items } = section;
  const filters = [t('All notes'), ...new Set(items.flatMap(item => item.tags))];
  const currentFilter = filter < filters.length ? filter : 0;
  return <section id={section.id}>
    <SectionHeading number={number} title={section.title} subtitle={section.subtitle} link={section.indexLabel} onClick={() => {
      setFilter(0);
      onOpen(createCollection(type === 'projects' ? section.indexLabel : section.title, t('{{section}} index', { section: section.title }), items));
    }} />
    {type === 'notes' && items.length > 0 && <div className="note-filters flex flex-wrap gap-2 mt-2 mb-4" aria-label={t('Filter {{section}}', { section: section.title.toLowerCase() })}>
      {filters.map((label, index) => <button key={index} aria-pressed={currentFilter === index} onClick={() => setFilter(index)}>{label}</button>)}
    </div>}
    <div className={`${type === 'gazette' ? 'gazette-grid' : type === 'projects' ? 'project-grid' : type === 'reports' ? 'report-grid' : 'notes-grid'} grid ${type === 'gazette' ? 'grid-cols-1' : type === 'notes' ? 'grid-cols-3' : 'grid-cols-2'} gap-6.5 mb-8 mobile:grid-cols-1`} aria-live={type === 'notes' ? 'polite' : undefined}>
      {items.map((item, index) => type === 'gazette' && section.id === 'gazette' && index === 0 ?
        <div className="gazette-feature" key={index}>
          <ProjectCard project={item} index={index} onOpen={onOpen} />
          <Crossword />
        </div>
        : type === 'projects' || type === 'gazette' ? <ProjectCard key={index} project={item} index={index} onOpen={onOpen} />
        : type === 'reports' ? <ReportCard key={index} report={item} index={index} onOpen={onOpen} />
          : (currentFilter === 0 || item.tags.includes(filters[currentFilter])) && <TechnicalNoteCard key={index} note={item} number={index + 1} onOpen={onOpen} />)}
    </div>
    {section.disclosure && <div className="sample-disclosure mt-5.5 mb-7.75 pt-2.5 flex gap-3.25 mobile:flex-col mobile:gap-1.5">{t("EDITOR’S NOTE")} <span>{section.disclosure}</span></div>}
  </section>;
}

export function ContentSection({ section, number, profile, courses, onOpen }: { courses?: Course[]; section: Section; number: string; profile: Profile; onOpen: ArticleOpener }) {
  switch (section.type) {
    case 'introduction': return <Introduction section={section} profile={profile} />;
    case 'experience': return <Experience section={section} number={number} profile={profile} courses={courses} />;
    case 'contact': return <ContactSection section={section} onOpen={onOpen} />;
    case 'text': return <section id={section.id} className="custom-section">
      <div className="section-heading flex items-center gap-3 py-3 mb-5"><span className="section-number">{number}</span><h2>{section.title}</h2><span className="section-subtitle">{section.subtitle}</span></div>
      {section.paragraphs.map((paragraph, index) => <p key={index} className="mb-4 whitespace-pre-line">{paragraph}</p>)}
    </section>;
    default: return <Collection section={section} number={number} onOpen={onOpen} />;
  }
}
