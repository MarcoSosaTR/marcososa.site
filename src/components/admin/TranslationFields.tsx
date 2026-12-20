import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { sourceTexts, spanishText } from '../../content/translations';
import type { Profile } from '../../types/content';

export function TranslationFields({ profile, onChange }: { profile: Profile; onChange: (next: Profile) => void }) {
  const { t } = useTranslation();
  const [sectionId, setSectionId] = useState('');
  const target = profile.sections.find(item => item.id === sectionId) ?? profile;

  function update(text: string, translation: string) {
    const es = { ...target.es, [text]: translation };
    if (translation === spanishText({ ...target, es: undefined }, text)) delete es[text];
    const patch = { es: Object.keys(es).length ? es : undefined };
    if ('sections' in target) onChange({ ...target, ...patch });
    else onChange({ ...profile, sections: profile.sections.map(item =>
      item === target ? { ...item, ...patch } : item) });
  }

  return <div className="admin-panel-body admin-fields translation-fields">
    <label>{t('Choose content')}
      <select value={sectionId} onChange={event => setSectionId(event.target.value)}>
        <option value="">{t('Profile & masthead')}</option>
        {profile.sections.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
    </label>
    <p className="admin-muted">{t('Clear a translation to show the original. Repeated text shares a translation within this section.')}</p>
    {sourceTexts(target).map(text =>
      <label key={text} className="translation-row">
        <span lang="en" dir="auto">{text}</span>
        <textarea lang="es" placeholder="Traducción al español" rows={text.length > 85 ? 5 : 2}
          value={spanishText(target, text)} onChange={event => update(text, event.target.value)} />
      </label>
    )}
  </div>;
}
