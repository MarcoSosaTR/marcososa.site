import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import type { ContentDocument, ContentSection, Profile } from '../../types/content';
import { validateContent } from '../../../shared/content-schema.mjs';
import { exportContent, saveContent, SessionExpired, type ContentSnapshot } from '../../content/store';
import { newId, newSection, sectionTypes } from '../../content/templates';
import { LanguageSwitch } from '../LanguageSwitch';
import { CourseFields } from './CourseFields';
import { TranslationFields } from './TranslationFields';
import { pruneTranslations } from '../../content/translations';
import { Field, SectionFields } from './Fields';
import './admin.css';

const identityLabels: Record<keyof Profile['identity'], string> = {
  name: 'Author name', email: 'Email', phone: 'Phone', edition: 'Edition label',
  technologies: 'Technologies', specialty: 'Specialty', description: 'Byline description', caption: 'Top bar caption',
};

export function Admin({ snapshot, onSaved, onDirtyChange, onExpired, onLogout }: { onExpired: () => void; onLogout: () => Promise<void>; snapshot: ContentSnapshot; onSaved: (snapshot: ContentSnapshot) => void; onDirtyChange: (dirty: boolean) => void }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<ContentDocument>(() => structuredClone(snapshot.document));
  const [selectedId, setSelectedId] = useState(draft.activeProfileId);
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [tab, setTab] = useState<'sections' | 'identity' | 'translations' | 'courses'>('sections');
  const [newType, setNewType] = useState<ContentSection['type']>('text');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const upload = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(snapshot.document);
  const multipleProfiles = draft.profiles.length > 1;
  const profile = draft.profiles.find(item => item.id === selectedId) || draft.profiles[0];
  const section = profile.sections.find(item => item.id === sectionId);
  const active = draft.profiles.find(item => item.id === draft.activeProfileId)!;
  const savedActive = snapshot.document.profiles.find(item => item.id === snapshot.document.activeProfileId)!;

  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);

  const edit = (next: ContentDocument) => { setDraft(next); setMessage(''); setError(''); };
  const updateProfile = (next: Profile) => edit({ ...draft, profiles: draft.profiles.map(item => item.id === profile.id ? pruneTranslations(next) : item) });
  const updateSection = (next: ContentSection) => updateProfile({ ...profile, sections: profile.sections.map(item => item.id === next.id ? pruneTranslations(next) : item) });
  const moveSection = (index: number, direction: number) => {
    const sections = [...profile.sections];
    [sections[index], sections[index + direction]] = [sections[index + direction], sections[index]];
    updateProfile({ ...profile, sections });
  };
  async function save() {
    setSaving(true); setError(''); setMessage('');
    try {
      const next = await saveContent(snapshot, draft);
      onSaved(next);
      setMessage('Saved. {{name}} is now the live edition.');
    } catch (reason) { if (reason instanceof SessionExpired) return onExpired(); setError(reason instanceof Error ? reason.message : t("Could not save content.")); }
    finally { setSaving(false); }
  }
  async function importFile(file: File) {
    try {
      if (file.size > 2_000_000) throw new Error('Content must be smaller than 2 MB.');
      const next = validateContent(JSON.parse(await file.text()));
      if (!window.confirm(t("Replace the editor draft with this JSON file? The live site changes only when you save."))) return;
      edit(next); setSelectedId(next.activeProfileId); setSectionId(null);
      setMessage('JSON imported into the draft. Review it, then save to publish.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : t("Invalid JSON file.")); }
  }
  function duplicateProfile() {
    const copy = { ...structuredClone(profile), id: newId('profile'), name: `${profile.name} copy` };
    edit({ ...draft, profiles: [...draft.profiles, copy] }); setSelectedId(copy.id); setSectionId(null);
  }

  return <div className="admin-shell">
    <header className="admin-header">
      <a className="admin-brand" href="#">LDG<span>✳</span><span className="admin-brand-label">{t("THE EDITOR’S DESK")}</span></a>
      <div className="admin-actions"><LanguageSwitch /><a href="#" className="admin-back">{t("← Back to edition")}</a>
        <button className="admin-button" disabled={saving} onClick={async () => {
          if (dirty && !window.confirm(t("Discard unsaved edits and sign out?"))) return;
          setSaving(true);
          try { await onLogout(); } catch { setError('Could not sign out. Try again.'); setSaving(false); }
        }}>{t("Sign out")}</button>
      </div>
    </header>
    <main className="admin-main">
      <div className="admin-title-row"><div><p className="admin-eyebrow">{t("LE DEV GAZETTE / CONTENT STUDIO")}</p><h1>{t("Your work. Your edition.")}</h1><p>{t("Edit your portfolio, résumé and translations in one place.")}</p></div><span className="admin-storage">{t("● Server JSON")}</span></div>
      <div className="admin-publish-bar">
        <div><span className="admin-eyebrow">{t("LIVE EDITION")}</span><strong>{savedActive.name}</strong>{draft.activeProfileId !== snapshot.document.activeProfileId && <small>{t("Next save →")} {active.name}</small>}</div>
        <div className="admin-actions"><span className="admin-save-state">{dirty ? t("● Unsaved changes") : t("All changes saved")}</span><a href="/" target="_blank" rel="noreferrer" className="admin-button">{t("View saved edition ↗")}</a><button type="button" className="admin-primary" disabled={saving || !dirty} onClick={() => void save()}>{saving ? t("Saving…") : t("Save & publish")}</button></div>
      </div>
      {error && <p role="alert" className="admin-error">{t(error)}</p>}
      {message && <p role="status" className="admin-success">{t(message, { name: active.name })}</p>}
      <fieldset disabled={saving} className="admin-workspace">
        <legend className="sr-only">{t("Edition editor")}</legend>
        <aside className="admin-sidebar">
          {multipleProfiles ? <>
          <p className="admin-eyebrow">{t("01 / PROFILES")}</p><h2>{t("Choose a perspective")}</h2><p className="admin-muted">{t("Each profile keeps its own content and section order.")}</p>
          <div className="admin-profiles" aria-label={t("Profiles")}>{draft.profiles.map(item => <button type="button" className={`admin-profile ${item.id === profile.id ? 'is-selected' : ''}`} key={item.id} aria-pressed={item.id === profile.id} onClick={() => { setSelectedId(item.id); setSectionId(null); }}><span>{item.name}</span><small>{item.id === draft.activeProfileId ? t("● Active on save") : t('{{count}} visible sections', { count: item.sections.filter(part => part.enabled).length })}</small></button>)}</div>
          </> : <div className="admin-single-profile">
            <p className="admin-eyebrow">{t('01 / PROFILE')}</p>
            <h2>{profile.identity.name}</h2>
            <p className="admin-muted">{t('{{count}} visible sections', { count: profile.sections.filter(part => part.enabled).length })}</p>
          </div>}
          <button type="button" className="admin-button admin-full" disabled={draft.profiles.length >= 30} onClick={duplicateProfile}>{t("+ Duplicate profile")}</button>
          <div className="admin-file-tools"><p className="admin-eyebrow">{t("YOUR CONTENT, PORTABLE")}</p><button type="button" className="admin-button" onClick={() => exportContent(draft)}>{t("Export JSON ↓")}</button><button type="button" className="admin-button" onClick={() => upload.current?.click()}>{t("Import JSON ↑")}</button>
            <input ref={upload} className="sr-only" aria-label={t("Import JSON file")} type="file" accept=".json,application/json" onChange={event => { const file = event.target.files?.[0]; if (file) void importFile(file); event.target.value = ''; }} />
            <p className="admin-muted">{t("Export a backup before importing changes.")}</p>
          </div>
          <button type="button" className="admin-small" disabled={!dirty} onClick={() => { if (window.confirm(t("Discard all unsaved changes?"))) { edit(structuredClone(snapshot.document)); setSelectedId(snapshot.document.activeProfileId); setSectionId(null); } }}>{t("Discard changes")}</button>
        </aside>
        <section className="admin-panel" aria-label={t("Profile editor")}>
          <div className="admin-panel-heading"><div><p className="admin-eyebrow">{t("02 / EDIT THE EDITION")}</p><h2>{profile.name}</h2></div>{multipleProfiles && <button type="button" className="admin-button" disabled={profile.id === draft.activeProfileId} onClick={() => edit({ ...draft, activeProfileId: profile.id })}>{profile.id === draft.activeProfileId ? t("✓ Active profile") : t("Use this profile")}</button>}</div>
          <div className="admin-tabs" aria-label={t("Editor views")}><button type="button" aria-pressed={tab === 'sections'} onClick={() => setTab('sections')}>{t("Sections")} <span>{profile.sections.length}</span></button><button type="button" aria-pressed={tab === 'identity'} onClick={() => setTab('identity')}>{t("Profile & masthead")}</button>
            <button type="button" aria-pressed={tab === 'courses'} onClick={() => setTab('courses')}>{t('Courses')}</button>
            <button type="button" aria-pressed={tab === 'translations'} onClick={() => setTab('translations')}>{t('Spanish translations')}</button>
          </div>
          {tab === 'courses' ? <CourseFields courses={draft.courses ?? []} onChange={courses => edit({ ...draft, courses })} />
            : tab === 'translations' ? <TranslationFields key={profile.id} profile={profile} onChange={updateProfile} />
            : tab === 'identity' ? <div className="admin-panel-body admin-fields">
            <Field label={t("Profile name")} value={profile.name} onChange={name => updateProfile({ ...profile, name })} />
            <div className="admin-field-pair">{(Object.keys(identityLabels) as (keyof Profile['identity'])[]).map(key => <Field key={key} label={t(identityLabels[key])} value={profile.identity[key]} onChange={value => updateProfile({ ...profile, identity: { ...profile.identity, [key]: value } })} />)}</div>
            {multipleProfiles && <><button type="button" className="admin-danger" disabled={profile.id === draft.activeProfileId} onClick={() => { if (window.confirm(t('Delete the “{{name}}” profile?', { name: profile.name }))) { edit({ ...draft, profiles: draft.profiles.filter(item => item.id !== profile.id) }); setSelectedId(draft.activeProfileId); setSectionId(null); } }}>{t("Delete profile")}</button><small className="admin-muted">{t("To delete an active profile, select another profile to use first.")}</small></>}
          </div> : <div className="admin-panel-body">
            <p className="admin-muted">{t("Arrange your edition below. Select a section to edit its content.")}</p>
            <div className="admin-sections">{profile.sections.map((item, index) => <div className={`admin-section-row ${sectionId === item.id ? 'is-selected' : ''}`} key={item.id}>
              <button type="button" className="admin-section-select" aria-pressed={sectionId === item.id} onClick={() => setSectionId(sectionId === item.id ? null : item.id)}><span className="admin-section-number">{String(index + 1).padStart(2, '0')}</span><span><strong>{item.title}</strong><small>{t(sectionTypes.find(type => type.type === item.type)!.label)} · {item.enabled ? t("Visible") : t("Hidden")}</small></span></button>
              <div className="admin-section-controls"><button type="button" aria-label={t('Move {{title}} up', { title: item.title })} disabled={index === 0} onClick={() => moveSection(index, -1)}>↑</button><button type="button" aria-label={t('Move {{title}} down', { title: item.title })} disabled={index === profile.sections.length - 1} onClick={() => moveSection(index, 1)}>↓</button><button type="button" aria-label={`${item.enabled ? t("Hide") : t("Show")} ${item.title}`} aria-pressed={item.enabled} onClick={() => updateSection({ ...item, enabled: !item.enabled })}>{item.enabled ? t("Hide") : t("Show")}</button></div>
            </div>)}</div>
            <div className="admin-add-section"><label htmlFor="new-section-type">{t("New section")}</label><select id="new-section-type" value={newType} onChange={event => setNewType(event.target.value as ContentSection['type'])}>{sectionTypes.map(item => <option key={item.type} value={item.type}>{t(item.label)}</option>)}</select><button type="button" className="admin-button" disabled={profile.sections.length >= 50} onClick={() => { const next = newSection(newType); updateProfile({ ...profile, sections: [...profile.sections, next] }); setSectionId(next.id); }}>{t("+ Add section")}</button></div>
            {section ? <div className="admin-section-editor" key={`${profile.id}-${section.id}`}><div className="admin-row"><div><p className="admin-eyebrow">{t("SECTION CONTENT")}</p><h3>{section.title}</h3></div><button type="button" className="admin-danger" onClick={() => { if (window.confirm(t('Remove “{{title}}” and its content?', { title: section.title }))) { updateProfile({ ...profile, sections: profile.sections.filter(item => item.id !== section.id) }); setSectionId(null); } }}>{t("Remove section")}</button></div><SectionFields section={section} onChange={updateSection} /></div> : <p className="admin-empty">{t("Select a section above to start editing.")}</p>}
          </div>}
        </section>
      </fieldset>
      <footer className="admin-footer"><span>{t("LE DEV GAZETTE · THE EDITOR’S DESK")}</span><span>{t("No database. Just your content.")}</span></footer>
    </main>
  </div>;
}
