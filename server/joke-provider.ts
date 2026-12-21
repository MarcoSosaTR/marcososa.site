import { jokeText, type JokeLanguage } from "../shared/joke.ts";

const englishUrl = "https://api.api-ninjas.com/v1/dadjokes";
const blockedFlags = ["nsfw", "religious", "political", "racist", "sexist", "explicit"];
const spanishUrl = "https://v2.jokeapi.dev/joke/Programming,Misc,Pun" +
  "?lang=es&safe-mode&blacklistFlags=" + blockedFlags.join(",");

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function spanishJoke(data: unknown): string | null {
  if (!isRecord(data)) return null;
  const { error, lang, safe, flags, type, joke, setup, delivery } = data;
  if (error !== false || lang !== "es" || safe !== true) return null;
  if (!isRecord(flags) || !blockedFlags.every(flag => flags[flag] === false)) return null;

  if (type === "single") return jokeText(joke);
  if (type !== "twopart") return null;
  const first = jokeText(setup);
  const second = jokeText(delivery);
  return first && second ? jokeText(first + "\n" + second) : null;
}

export async function fetchJoke(
  language: JokeLanguage,
  apiKey?: string,
  fetchImpl = fetch,
): Promise<string | null> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (language === "en") {
    if (!apiKey) return null;
    headers["X-Api-Key"] = apiKey;
  }

  try {
    const response = await fetchImpl(language === "es" ? spanishUrl : englishUrl, {
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (language === "es") return spanishJoke(data);
    if (Array.isArray(data)) {
      for (const item of data) {
        if (!isRecord(item)) continue;
        const joke = jokeText(item.joke);
        if (joke) return joke;
      }
    }
  } catch {
    // Network errors, timeouts and invalid JSON all select the local fallback.
  }
  return null;
}
