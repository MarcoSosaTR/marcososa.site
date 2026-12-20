import { useTranslation } from 'react-i18next';
import developerPortrait from "../assets/msosa-1800.png";
import developerPortraitThumbsUp from "../assets/msosa-1800-thup.png";

export function DeveloperPortrait({ name, role }: { name: string; role: string }) {
  const { t } = useTranslation();
  return (
    <figure className="developer-photo-card float-left w-60 mt-0.75 mr-5 mb-2.5 ml-0 narrow:float-none narrow:w-45 narrow:max-w-full narrow:mt-0 narrow:mx-auto narrow:mb-5">
      <div className="developer-photo-swap relative">
        <img
          src={developerPortrait}
          alt={t("Vintage-style portrait of {{name}}", { name })}
          className="developer-photo"
          width={1086}
          height={1448}
          decoding="async"
        />
        <img
          src={developerPortraitThumbsUp}
          alt=""
          aria-hidden="true"
          className="developer-photo developer-photo-hover"
          width={1086}
          height={1448}
          loading="eager"
          fetchPriority="high"
        />
      </div>
      <figcaption className="photo-caption flex flex-col items-center gap-1.5 pt-1.5 text-center">
        <span className="photo-name">{name}</span>
        <span className="photo-role">{role}</span>
      </figcaption>
    </figure>
  );
}
