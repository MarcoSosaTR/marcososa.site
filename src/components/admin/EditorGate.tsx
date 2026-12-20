import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { loadEditor, SessionExpired, signIn, signOut, type ContentSnapshot } from '../../content/store';
import { LanguageSwitch } from '../LanguageSwitch';
import { Admin } from './Admin';
import './admin.css';

export function EditorGate({ onDirtyChange }: { onDirtyChange: (dirty: boolean) => void }) {
  const { t } = useTranslation();
  const [snapshot, setSnapshot] = useState<ContentSnapshot>();
  const [locked, setLocked] = useState(true);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    let active = true;
    loadEditor().then(data => {
      if (active) { setSnapshot(data); setLocked(false); }
    }).catch(reason => {
      if (active && !(reason instanceof SessionExpired)) { setError(reason.message); setAvailable(false); }
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  async function unlock(form: HTMLFormElement) {
    setBusy(true);
    setError('');
    const password = String(new FormData(form).get('password'));
    form.reset();
    try {
      await signIn(password);
      if (!snapshot) setSnapshot(await loadEditor());
      setLocked(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Could not sign in."));
    } finally { setBusy(false); }
  }

  async function logout() {
    await signOut();
    onDirtyChange(false);
    setSnapshot(undefined);
    setError('');
    setLocked(true);
    window.scrollTo(0, 0);
  }

  return <>
    {locked && <main className="admin-shell editor-login">
      <div className="login-sheet">
        <div className="login-tools"><a href="#" className="admin-brand">LDG<span>✳</span></a><LanguageSwitch /></div>
        <p className="admin-eyebrow">{t("LE DEV GAZETTE / PRIVATE ACCESS")}</p>
        <h1>{t("The editor’s desk")}</h1>
        {snapshot && <p>{t("Session expired. Sign in again to continue with your draft.")}</p>}
        {available && <form onSubmit={event => { event.preventDefault(); void unlock(event.currentTarget); }}>
          <label htmlFor="editor-password">{t("Admin password")}</label>
          <input id="editor-password" type="password" name="password" required autoComplete="current-password" disabled={busy} />
          <button className="admin-primary" disabled={busy}>{busy ? t("Checking access…") : t("Sign in")}</button>
        </form>}
        {error && <p role="alert" className="admin-error">{t(error)}</p>}
        <a href="#" className="admin-back">{t("← Back to edition")}</a>
      </div>
    </main>}
    {snapshot && <div hidden={locked}>
      <Admin snapshot={snapshot} onSaved={setSnapshot} onDirtyChange={onDirtyChange}
        onExpired={() => { setLocked(true); window.scrollTo(0, 0); }} onLogout={logout} />
    </div>}
  </>;
}
