import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createDadJokeHandler } from "./dad-joke.mjs";
import { createContentHandler } from "./content.mjs";
import { createCrosswordHandler } from "./crossword.mjs";

const publicRoot = fileURLToPath(new URL("../dist/", import.meta.url));
const dadJoke = createDadJokeHandler({ apiKey: process.env.API_NINJAS_KEY });
const crossword = createCrosswordHandler({ apiKey: process.env.APIVERVE_API_KEY });
const content = createContentHandler({ file: process.env.CONTENT_FILE || undefined, password: process.env.ADMIN_PASSWORD });
const portfolioPages = new Set(["/", "/resume", "/projects", "/case-studies", "/technical-notes", "/case-studies/microfrontends-module-federation"]);
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".json": "application/json",
};

async function servePage(request, response) {
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(request.url, "http://localhost").pathname,
    );
  } catch {
    response.writeHead(400);
    response.end();
    return;
  }
  const filename = resolve(
    publicRoot,
    `.${portfolioPages.has(pathname.replace(/\/$/, "") || "/") ? "/index.html" : pathname}`,
  );
  if (!filename.startsWith(resolve(publicRoot) + sep)) {
    response.writeHead(403);
    response.end();
    return;
  }
  try {
    const body = await readFile(filename);
    response.writeHead(200, {
      "Content-Type":
        mimeTypes[extname(filename)] ?? "application/octet-stream",
      "Content-Length": body.length,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": pathname.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "no-cache",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(404);
    response.end("Not found");
  }
}

const server = createServer((request, response) => {
  const serveExtras = () => crossword(request, response, () => dadJoke(request, response, () => servePage(request, response)));
  content(request, response, serveExtras).catch(() => {
    if (!response.headersSent) response.writeHead(500);
    response.end();
  });
});
const port = Number(process.env.PORT || 3000);
server.listen(port, process.env.HOST || "127.0.0.1", () => {
  console.log(`Dev Gazette is available on port ${port}`);
});
