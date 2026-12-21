export type JokeLanguage = "en" | "es";

export function jokeLanguage(params: URLSearchParams): JokeLanguage | null {
  const [language = "en", duplicate] = params.getAll("lang");
  if (duplicate !== undefined) return null;
  return language === "en" || language === "es" ? language : null;
}

export function jokeText(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2000) return null;
  return value.trim() || null;
}
