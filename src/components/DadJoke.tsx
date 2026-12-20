import { useTranslation } from 'react-i18next';
import illustration from "../assets/dadjokeoftoday.png";
import { fallbackDadJoke } from "../data/dadJoke";
import { useDadJoke } from "../hooks/useDadJoke";

export function DadJoke() {
  const { t, i18n } = useTranslation();
  const spanish = i18n.language === 'es';
  const { data: joke } = useDadJoke(!spanish);
  return (
    <section
      className="dad-joke relative min-w-0 border border-[#84785a] bg-[#eae6d6] p-4"
      aria-labelledby="dad-joke-title"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#bab197] pb-2">
        <span className="font-mono text-[10px] tracking-[1px] text-accent">
          {t("A MOMENT OF LEVITY")}
        </span>
        <span className="text-accent" aria-hidden="true">
          ✳
        </span>
      </div>
      <h3
        id="dad-joke-title"
        className="my-3 font-display text-[23px] font-semibold leading-tight tracking-[-0.5px]"
      >
        {t("Dad Joke of today")}
      </h3>
      <div className="flex items-center gap-3">
        <div
          className="min-w-0 flex-1 text-[12px] leading-relaxed text-[#525447] wrap:anywhere"
          aria-live="polite"
        >
          {spanish ? (
            <>
              <p className="mb-2 font-semibold text-newsprint">¿Qué le dijo un bit al otro?</p>
              <p>¡Nos vemos en el <strong>bus</strong>!</p>
            </>
          ) : joke ? (
            <p className="whitespace-pre-line">{joke}</p>
          ) : (
            <>
              <p className="mb-2 font-semibold text-newsprint">
                {fallbackDadJoke.setup}
              </p>
              <p>
                {fallbackDadJoke.punchline}{" "}
                <strong className="font-semibold text-newsprint">
                  {fallbackDadJoke.emphasis}
                </strong>
                !
              </p>
            </>
          )}
        </div>
        <img
          src={illustration}
          alt=""
          aria-hidden="true"
          width={1254}
          height={1254}
          className="h-auto w-22 max-w-[32%] shrink-0 self-center object-contain mix-blend-multiply opacity-90"
          decoding="async"
        />
      </div>
      <p className="mt-3 border-t border-[#bab197] pt-2 font-mono text-[7px] tracking-[0.8px] text-[#68624f]">
        {t("A SMALL BREAK FROM SERIOUS CODING.")}
      </p>
    </section>
  );
}
