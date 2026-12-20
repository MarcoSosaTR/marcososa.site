import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import es from './locales/ui.es.json';
import content from './locales/content.es.json';

const preference = 'dev-gazette.language';
function initialLanguage() {
  try { return localStorage.getItem(preference) === 'es' ? 'es' : 'en'; }
  catch { return 'en'; }
}

i18n.on('languageChanged', language => {
  document.documentElement.lang = language;
  document.title = i18n.t('Marco Sosa — Senior Web Application Developer | Le Dev Gazette');
  document.querySelector('meta[name="description"]')?.setAttribute('content',
    i18n.t('Marco Sosa, Senior Web Application Developer specializing in React and TypeScript, with experience in PHP, Symfony, REST APIs and SQL.'));
  try { localStorage.setItem(preference, language); } catch { /* Private browsing may block storage. */ }
});

void i18n.use(initReactI18next).init({
  lng: initialLanguage(), fallbackLng: 'en', supportedLngs: ['en', 'es'],
  resources: { en: { translation: {} }, es: { translation: es, content } },
  keySeparator: false, nsSeparator: false, initAsync: false,
  interpolation: { escapeValue: false },
});

export default i18n;
