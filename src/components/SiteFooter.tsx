import { useTranslation } from 'react-i18next';
import { socialProfiles } from "../data/contact";
import { Arrow } from "./Editorial";
import type { Profile } from "../types/content";
export function SiteFooter({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const contact = profile.sections.find(section => section.enabled && section.type === 'contact');
  return (
    <footer className="flex justify-between items-center pt-6 pb-6.25 mobile:items-start mobile:gap-5.75 mobile:flex-col">
      <div>
        <a className="footer-brand" href="#">
          Le Dev Gazette<span aria-hidden="true">✳</span>
        </a>
        <p>{t('Written in code. Built by {{author}}.', { author: profile.identity.name })}</p>
      </div>
      <div className="footer-links flex gap-5.75 mobile:w-full mobile:justify-between mobile:gap-2.5">
        {socialProfiles.map(({ name, url }) => (
          <a key={name} href={url} target="_blank" rel="noreferrer">
            {name} <Arrow />
          </a>
        ))}
        {contact && <a href={`#${contact.id}`}>
          {t("Contact")} <Arrow />
        </a>}
        <a href="#">{t("Back to top ↑")}</a>
        <a href="#admin">{t("Edit edition")}</a>
      </div>
    </footer>
  );
}

export function Colophon({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  return (
    <div className="colophon flex justify-between pt-5 px-0 pb-6.25">
      <span>© {new Date().getFullYear()} {profile.identity.name.toUpperCase()}</span>
      <span>{t("MADE WITH REACT, TYPESCRIPT & ATTENTION TO DETAIL.")}</span>
      <span>
        {t("END OF EDITION")}{" "}
        <span className="gold" aria-hidden="true">
          ✳
        </span>
      </span>
    </div>
  );
}
