import { useQuery } from "@tanstack/react-query";
import { jokeText, type JokeLanguage } from "../../shared/joke";

async function fetchDadJoke(language: JokeLanguage, signal: AbortSignal): Promise<string | null> {
  const url = language === "es" ? "/api/dad-joke?lang=es" : "/api/dad-joke";
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(6500)]),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("The joke is unavailable");
  const data: unknown = await response.json();
  if (typeof data !== "object" || data === null || !("joke" in data))
    return null;
  return jokeText(data.joke);
}

export function useDadJoke(language: JokeLanguage) {
  return useQuery({
    queryKey: ["dad-joke", language],
    queryFn: ({ signal }) => fetchDadJoke(language, signal),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
