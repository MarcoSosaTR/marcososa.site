import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { localizedProfile } from './content/translations';
import i18n from './i18n';
import type { Article } from './types/article';
import type { ContentDocument } from './types/content';
import { TopBar, SiteHeader } from './components/SiteHeader';
import { SiteFooter, Colophon } from './components/SiteFooter';
import { ArticleDialog } from './components/ArticleDialog';
import { Courses } from './components/Courses';
import { ContentSection } from './components/ContentSection';
import { EditorGate } from './components/admin/EditorGate';
import { loadContent } from './content/store';

export default function App() {
  const { t, i18n: { language } } = useTranslation();
  const [popup, setPopup] = useState<Article | { contactId: string } | null>(null);
  const [edition, setEdition] = useState<ContentDocument>();
  const [error, setError] = useState('');
  const [hash, setHash] = useState(window.location.hash);
  const admin = hash === '#admin';
  const profile = useMemo(() => {
    const active = edition?.profiles.find(item => item.id === edition.activeProfileId);
    return active && localizedProfile(active, language);
  }, [edition, language]);
  const dirty = useRef(false);
  const loaded = Boolean(edition);
  useEffect(() => {
    if (loaded && !admin && hash && !hash.startsWith('#article/')) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    }
  }, [loaded, admin, hash]);

  useEffect(() => {
    const onHash = () => {
      const next = window.location.hash;
      if (next !== '#admin' && dirty.current && !window.confirm(i18n.t('Discard your unsaved changes and leave the editor?'))) {
        window.location.hash = 'admin';
        return;
      }
      if (next !== '#admin') dirty.current = false;
      setPopup(null);
      setHash(next);
      if (next === '#admin') window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (admin) return;
    let active = true;
    let allowFallback = !loaded;
    let refreshing = false;
    function refresh() {
      if (refreshing) return;
      refreshing = true;
      loadContent(allowFallback).then(value => {
        allowFallback = false;
        if (active) { setEdition(value); setError(''); }
      }).catch(reason => { if (active) setError(reason.message); })
        .finally(() => { refreshing = false; });
    }
    refresh();
    window.addEventListener('focus', refresh);
    return () => { active = false; window.removeEventListener('focus', refresh); };
  }, [admin]);

  if (admin) return <EditorGate onDirtyChange={value => { dirty.current = value; }} />;
  if (!profile) return <main className="content-loading"><h1>Le Dev Gazette</h1><p role={error ? 'alert' : 'status'}>{t(error || 'Opening the edition…')}</p>{error && <button onClick={() => window.location.reload()}>{t('Try again')}</button>}</main>;
  const sections = profile.sections.filter(section => section.enabled);
  const slug = hash.startsWith('#article/') ? hash.slice(9) : '';
  const linked = slug && sections.flatMap(section => 'items' in section ? section.items : []).find(item => item.slug === slug);

  const contact = popup && 'contactId' in popup ? sections.find(section => section.id === popup.contactId) : null;
  const article = popup && 'contactId' in popup ? (contact?.type === 'contact' ? contact.article : null) : popup;

  function openArticle(item: Article) {
    const contactSection = sections.find(section => section.type === 'contact' && section.article === item);
    if (contactSection) {
      setPopup({ contactId: contactSection.id });
    } else if (item.slug) {
      window.history.pushState({ article: true }, '', '#article/' + item.slug);
      setHash(window.location.hash);
      setPopup(null);
    } else setPopup(item);
  }

  function closeArticle() {
    setPopup(null);
    if (!slug) return;
    if (window.history.state?.article) window.history.back();
    else { window.history.replaceState(null, '', window.location.pathname + window.location.search); setHash(''); }
  }

  let sectionNumber = 0;
  return <>
    <a href="#main" className="skip-link">{t('Skip to content')}</a>
    {error && <p role="alert" className="content-loading">{t(error)} {t('Showing the last loaded edition.')}</p>}
    {slug && !linked && <p role="status" className="content-loading">{t('This story is unavailable in the current edition.')} <a href="#">{t('View the front page')}</a></p>}
    <div className="site-shell max-w-340 my-auto mx-auto py-0 px-12 wide:max-w-355 tablet:py-0 tablet:px-7 mobile:py-0 mobile:px-4 phone:py-0 phone:px-2.5">
      <TopBar profile={profile} />
      <div className="paper">
        <SiteHeader key={profile.id} profile={profile} />
        <main id="main">
          <Courses courses={edition?.courses} />
          {sections.map(section => {
            if (!['introduction', 'contact'].includes(section.type)) sectionNumber++;
            return <ContentSection key={profile.id + '-' + section.id} section={section} profile={profile} courses={edition?.courses} number={String(sectionNumber).padStart(2, '0')} onOpen={openArticle} />;
          })}
        </main>
        <SiteFooter profile={profile} />
      </div>
      <Colophon profile={profile} />
    </div>
    <ArticleDialog contact={contact ? profile.identity : undefined} article={linked || article} author={profile.identity.name} edition={profile.identity.edition} onClose={closeArticle} />
  </>;
}
