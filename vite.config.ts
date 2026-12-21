import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createDadJokeHandler } from "./server/dad-joke.mjs";
import { createContentHandler } from "./server/content.mjs";
import { createCrosswordHandler } from "./server/crossword.mjs";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const dadJoke = createDadJokeHandler({ apiKey: env.API_NINJAS_KEY });
  const crossword = createCrosswordHandler({ apiKey: env.APIVERVE_API_KEY });
  const content = createContentHandler({ file: env.CONTENT_FILE || undefined, password: env.ADMIN_PASSWORD });
  return {
    server: { fs: { deny: ['.env', '.env.*', '.dev.vars*', '*.{crt,pem}', '**/.git/**', '**/.wrangler/**', '**/data/content*.json*'] } },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "gazette-api",
        configureServer(server) {
          server.middlewares.use(crossword);
          server.middlewares.use(content);
          server.middlewares.use(dadJoke);
        },
        configurePreviewServer(server) {
          server.middlewares.use(crossword);
          server.middlewares.use(content);
          server.middlewares.use(dadJoke);
        },
      },
    ],
  };
});
