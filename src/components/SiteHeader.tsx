import { useTranslation } from 'react-i18next';
import { useState } from "react";
import whatsappLogo from "../assets/whatsapp.svg";
import type { Profile } from "../types/content";
import { LanguageSwitch } from './LanguageSwitch';
import { Arrow } from "./Editorial";
export function TopBar({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const contact = profile.sections.find(section => section.enabled && section.type === 'contact');
  return (
    <div className="topbar h-18 flex items-center justify-between mobile:h-14.5">
      <a href="#" className="wordmark" aria-label={t("Le Dev Gazette home")}>
        LDG<span>✳</span>
      </a>
      <span className="topbar-caption">
        {profile.identity.caption}
      </span>
      <div className="edition-tools">
      {contact && <a className="availability flex items-center gap-2.25" href={`#${contact.id}`}>
        <span />
        {t("Let’s build something")} <Arrow />
      </a>}
      <LanguageSwitch />
      </div>
    </div>
  );
}

export function SiteHeader({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const sections = profile.sections.filter(section => section.enabled);
  const intro = sections.find(section => section.type === 'introduction');
  const navigationLinks = [[t('Front page'), '#'], ...sections.filter(section => section.type !== 'introduction' && section.type !== 'contact').map(section => [section.title, `#${section.id}`])];
  return (
    <header>
      <div className="edition-line flex justify-between pt-4.5 px-0 pb-3.25 mobile:pt-3.25">
        <span>{profile.identity.edition}</span>
        <span>
          VOL. 01 <span className="mx-3">/</span> {t("EST. 2026")}
        </span>
      </div>
      <div className="masthead flex justify-between items-center pt-3.75 px-0 pb-4.75 mobile:justify-center mobile:py-5 mobile:px-0">
        <div className="masthead-side">
          {t("BUILT WITH INTENT.")}
          <br />
          {t("CRAFTED WITH CARE.")}<span>{t("EST. MMXXVI")}</span>
        </div>
        <a href="#" aria-label={t("Le Dev Gazette home")}>
          <h1>
            Le Dev Gazette
            <span className="masthead-star" aria-hidden="true">
              ✳
            </span>
          </h1>
        </a>
        <div className="masthead-side right">
          {profile.identity.technologies}
          <br />
          {profile.identity.specialty}<span>{t("THE WEB, WELL BUILT.")}</span>
        </div>
      </div>
      <div className="byline flex justify-between items-center py-2.5 px-0 mobile:justify-center mobile:py-2.5 mobile:px-0">
        <span className="lg:text-[16px]">
          {t("A PORTFOLIO BY")} <strong>{profile.identity.name.toUpperCase()}</strong>
          <span className="hidden lg:inline">
            {" "}
            - {profile.identity.email} -{" "}
            <span className="inline-flex items-center gap-1.5 align-middle whitespace-nowrap">
              <img
                src={whatsappLogo}
                alt="WhatsApp"
                width={20}
                height={20}
                className="block size-5 shrink-0"
              />
              <span>{profile.identity.phone}</span>
            </span>
          </span>
        </span>
        <span className="lg:text-[12px]">
          {profile.identity.description}
        </span>
      </div>
      <nav
        aria-label={t("Main navigation")}
        className="flex min-h-12 items-center justify-between border-b border-[#9f9f8d] font-condensed text-[13px] font-semibold uppercase tracking-[0.8px] mobile:text-[10px] mobile:tracking-[0.3px] phone:block phone:text-[12px]"
      >
        <button
          className="mobile-menu hidden phone:flex phone:w-full phone:justify-between phone:py-3.5"
          aria-expanded={menuOpen}
          aria-controls="nav-links"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {t("Explore the edition")} <span>{menuOpen ? "−" : "+"}</span>
        </button>
        <div
          id="nav-links"
          className={`nav-links flex gap-7.5 self-stretch items-center mobile:gap-3.75 phone:flex-col phone:items-stretch phone:gap-0 ${menuOpen ? "phone:flex" : "phone:hidden"}`}
        >
          {navigationLinks.map(([label, href], i) => (
            <a
              key={href}
              className={i === 0 ? "front-page" : ""}
              href={href}
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </a>
          ))}
        </div>
        {intro && <a href={`#${intro.id}`} className="about-nav">{intro.title} <Arrow /></a>}
      </nav>
    </header>
  );
}
