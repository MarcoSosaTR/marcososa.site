import type { ArticleOpener } from "../types/article";
import type { ContactContentSection } from "../types/content";
import { Arrow } from "./Editorial";
export function ContactSection({ onOpen, section }: { onOpen: ArticleOpener; section: ContactContentSection }) {
  return (
    <section
      className="contact-strip py-6.5 px-0 flex justify-between items-center mobile:items-start mobile:gap-5 mobile:flex-col"
      id={section.id}
    >
      <div>
        <div className="eyebrow">
          {section.subtitle}
        </div>
        <h2>{section.title}</h2>
      </div>
      <button className="primary-button" onClick={() => onOpen(section.article)}>
        {section.buttonLabel} <Arrow />
      </button>
    </section>
  );
}
