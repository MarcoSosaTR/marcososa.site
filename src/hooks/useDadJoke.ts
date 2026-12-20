import { useQuery } from "@tanstack/react-query";

async function fetchDadJoke(signal: AbortSignal): Promise<string | null> {
  const response = await fetch("/api/dad-joke", {
    signal: AbortSignal.any([signal, AbortSignal.timeout(6500)]),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("The joke is unavailable");
  const data: unknown = await response.json();
  if (typeof data !== "object" || data === null || !("joke" in data))
    return null;
  return typeof data.joke === "string" &&
    data.joke.trim().length > 0 &&
    data.joke.length <= 2000
    ? data.joke.trim()
    : null;
}

export function useDadJoke(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ["dad-joke"],
    queryFn: ({ signal }) => fetchDadJoke(signal),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: false,
  });
}
