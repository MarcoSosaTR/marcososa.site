import { useTranslation } from 'react-i18next';
import type { Course } from '../../types/content';
import { Field } from './Fields';

export function CourseFields({ courses, onChange }: { courses: Course[]; onChange: (next: Course[]) => void }) {
  const { t } = useTranslation();
  return <div className="admin-panel-body admin-fields">
    <div className="admin-row">
      <p className="admin-muted">{t('Courses appear below the navigation, newest first.')}</p>
      <button type="button" className="admin-button" onClick={() =>
        onChange([...courses, { title: '', issuer: '', issued: '', url: '' }])}>{t('+ Add course')}</button>
    </div>
    {courses.map((course, index) => {
      function field(key: keyof Course, label: string, type = 'text') {
        return <Field label={label} type={type} value={course[key] ?? ''} onChange={value =>
          onChange(courses.map((item, i) => i === index ? { ...item, [key]: value } : item))} />;
      }
      return <fieldset className="admin-list admin-fields" key={index}>
        <legend>{course.title || t('New course')}</legend>
        {field('title', t('Course title'))}
        <div className="admin-field-pair">
          {field('issuer', t('Issuer'))}
          {field('issued', t('Month issued'), 'month')}
        </div>
        {field('url', t('Credential URL'), 'url')}
        {field('credentialId', t('Credential ID (optional)'))}
        <div className="admin-field-pair">
          {field('issuerUrl', t('Issuer URL (optional)'), 'url')}
          {field('logo', t('Logo URL (optional)'))}
        </div>
        <button type="button" className="admin-danger" onClick={() => {
          if (window.confirm(t('Remove this course from the portfolio?'))) onChange(courses.filter((_, i) => i !== index));
        }}>{t('Remove course')}</button>
      </fieldset>;
    })}
  </div>;
}
