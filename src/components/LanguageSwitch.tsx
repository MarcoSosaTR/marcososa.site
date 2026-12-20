import { useTranslation } from 'react-i18next';

export function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  return <div className="language-switch" role="group" aria-label={t('Language')}>
    {(['en', 'es'] as const).map(language => (
      <button key={language} type="button" lang={language} aria-label={language === 'es' ? 'Español' : 'English'}
        aria-pressed={i18n.language === language} onClick={() => void i18n.changeLanguage(language)}>
        {language.toUpperCase()}
      </button>
    ))}
  </div>;
}
