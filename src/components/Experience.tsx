import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Course, ExperienceSection, Profile } from '../types/content';
import { SectionHeading, Tags } from './Editorial';

type Props = { section: ExperienceSection; profile: Profile; number: string; courses?: Course[] };

export function Experience({ section, profile, number, courses }: Props) {
  const { t, i18n } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [download, setDownload] = useState<'ready' | 'busy' | 'failed'>('ready');
  async function saveResume() {
    if (download === 'busy') return;
    setDownload('busy');
    try {
      const { downloadResume } = await import('../content/resume');
      await downloadResume(profile, section, courses ?? [], i18n.language);
      setDownload('ready');
    } catch {
      setDownload('failed');
    }
  }
  return <section id={section.id} className="experience">
    <SectionHeading number={number} title={section.title} subtitle={section.subtitle}
      link={download === 'busy' ? t('Preparing PDF…') : t('Download résumé (PDF)')} onClick={saveResume} />
    {download === 'failed' && <p role="alert">{t('Download failed. Please try again.')}</p>}
    <ol>
      {section.roles.slice(0, expanded ? undefined : 3).map((job, index) =>
        <li key={index}>
          <div>
            <span className="job-period">{job.period}</span>
            <h3>{job.organization}</h3>
            <p className="job-role">{job.role}</p>
          </div>
          <div><p>{job.summary}</p><Tags items={job.tags} /></div>
        </li>)}
    </ol>
    {section.roles.length > 3 && <button className="career-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      <span aria-hidden="true">{expanded ? '−' : '+'}</span> {expanded ? t('Show recent positions') : t('Earlier experience')}
    </button>}
    {section.education && <p className="education"><strong>{t('Education')}</strong> {section.education}</p>}
  </section>;
}
