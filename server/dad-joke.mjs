import { jokeLanguage } from "../shared/joke.ts";
import { fetchJoke } from "./joke-provider.ts";

// Share each in-flight request and successful result for the current UTC day.
export function createDadJokeHandler({
  apiKey,
  fetchImpl = fetch,
  now = Date.now,
} = {}) {
  const cache = new Map();

  function loadJoke(language) {
    if (language === "es" && process.env.DISABLE_JOKEAPI === "1") return null;
    const time = now();
    const day = new Date(time).toISOString().slice(0, 10);
    const cached = cache.get(language);
    if (cached?.day === day && time < cached.retryAt) return cached.promise;

    const entry = { day, retryAt: Infinity };
    entry.promise = fetchJoke(language, apiKey, fetchImpl).then(joke => {
      if (!joke) entry.retryAt = now() + 60_000;
      return joke;
    });
    cache.set(language, entry);
    return entry.promise;
  }

  return async function dadJokeHandler(request, response, next) {
    if (request.url?.split("?")[0] !== "/api/dad-joke") return next();
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.setHeader("Cache-Control", "no-store");
    if (request.method !== "GET") {
      response.statusCode = 405;
      response.setHeader("Allow", "GET");
      response.end(JSON.stringify({ error: "Method not allowed" }));
      return;
    }
    const language = jokeLanguage(new URL(request.url, "http://localhost").searchParams);
    if (!language) {
      response.statusCode = 400;
      response.end(JSON.stringify({ error: "Expected lang=en or lang=es" }));
      return;
    }
    response.end(JSON.stringify({ joke: await loadJoke(language) }));
  };
}
