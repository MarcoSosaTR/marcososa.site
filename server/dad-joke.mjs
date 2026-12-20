const upstreamUrl = "https://api.api-ninjas.com/v1/dadjokes";

export async function fetchJoke(apiKey, fetchImpl = fetch) {
  let joke = null;
  try {
    const response = await fetchImpl(upstreamUrl, {
      headers: { "X-Api-Key": apiKey, Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      const payload = await response.json();
      if (Array.isArray(payload)) {
        const entry = payload.find(
          (item) =>
            typeof item?.joke === "string" &&
            item.joke.trim().length > 0 &&
            item.joke.length <= 2000,
        );
        joke = entry?.joke.trim() ?? null;
      }
    }
  } catch {
    // Missing data, network errors, and timeouts all select the local fallback.
  }
  return joke;
}

// One successful joke per UTC day and server process. No credentials reach React.
export function createDadJokeHandler({
  apiKey,
  fetchImpl = fetch,
  now = Date.now,
} = {}) {
  let cached = null;
  let pending = null;

  async function loadJoke(day) {
    const joke = await fetchJoke(apiKey, fetchImpl);
    cached = { day, joke, retryAt: now() + 60_000 };
    return joke;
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
    let joke = null;
    if (apiKey) {
      const day = new Date(now()).toISOString().slice(0, 10);
      if (cached?.day === day && (cached.joke || now() < cached.retryAt)) {
        joke = cached.joke;
      } else {
        pending ??= loadJoke(day).finally(() => {
          pending = null;
        });
        joke = await pending;
      }
    }
    response.end(JSON.stringify({ joke }));
  };
}
