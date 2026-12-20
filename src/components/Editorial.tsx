import { useTranslation } from 'react-i18next';
export function Arrow() {
  return <span aria-hidden="true">↗</span>;
}

export function Tags({ items }: { items: string[] }) {
  const { t } = useTranslation();
  return (
    <ul
      className="flex flex-wrap gap-1.5"
      aria-label={t("Technologies and concepts")}
    >
      {items.map((tag) => (
        <li className="tag" key={tag}>
          {tag}
        </li>
      ))}
    </ul>
  );
  
}

export function SectionHeading({
  number,
  title,
  subtitle,
  link,
  onClick,
}: {
  number: string;
  title: string;
  subtitle: string;
  link: string;
  onClick: () => void;
}) {
  return (
    <div className="section-heading flex items-center justify-between py-3 px-0 mb-5.75 gap-3 mobile:mb-4.5">
      <div className="flex items-baseline gap-3 phone:gap-1.75">
        <span className="section-number">{number}</span>
        <h2>{title}</h2>
        <span className="section-subtitle">{subtitle}</span>
      </div>
      <button onClick={onClick} className="text-link">
        {link} <Arrow />
      </button>
    </div>
  );
}
