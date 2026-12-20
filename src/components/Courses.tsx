import { useTranslation } from 'react-i18next';
import type { Course } from '../types/content';
import './courses.css';

export function Courses({ courses }: { courses?: Course[] }) {
  const { t, i18n } = useTranslation();
  if (!courses?.length) return null;
  const month = new Intl.DateTimeFormat(i18n.language === 'es' ? 'es-MX' : 'en-US', {
    month: 'short', year: 'numeric', timeZone: 'UTC',
  });

  return <section className="courses" aria-labelledby="courses-heading">
    <h2 id="courses-heading">
      <svg aria-hidden="true" viewBox="0 0 40 50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="m10 30-6 16 9-3 5 5 3-12m9-6 6 16-9-3-5 5-2-7" />
        <path d="m20 2 5 3 6 .5 2 6 4 4-1.5 6 .5 5-5 3-3 5-6-.5-5 2-5-4-5-1-1-6-3-5 3-5 .5-6 6-2Z" />
        <circle cx="20" cy="19" r="11" strokeWidth="1.3" />
        <path d="m14 19 4 4 8-8" />
      </svg>
      {t('Recent courses')}
    </h2>
    <ul>
      {[...courses].sort((a, b) => b.issued.localeCompare(a.issued)).map((course, index) => {
        const logo = course.logo && <img src={course.logo} width="56" height="56" alt="" />;
        const date = month.format(new Date(course.issued + '-01T00:00:00Z'));
        return <li key={`${index}-${course.url}`}>
          {logo && (course.issuerUrl
            ? <a href={course.issuerUrl} aria-label={course.issuer} target="_blank" rel="noreferrer">{logo}</a>
            : logo)}
          <div>
            <p><strong>{course.issuer}</strong> · <time dateTime={course.issued}>{t('Issued {{date}}', { date })}</time></p>
            <h3>{course.title}</h3>
            <div className="course-actions">
              <a href={course.url} target="_blank" rel="noreferrer">
                {t('Show credential')}<span className="sr-only"> {course.title}</span> <span aria-hidden="true">↗</span>
              </a>
              {course.credentialId && <details>
                <summary>{t('Credential ID')}</summary>
                <code>{course.credentialId}</code>
              </details>}
            </div>
          </div>
        </li>;
      })}
    </ul>
  </section>;
}
