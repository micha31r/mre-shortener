import { rm } from "node:fs/promises";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import type { Plugin } from "vite";

import { serveFunction } from "./dev/serve_function.ts";


const ROOT = import.meta.dirname;

const settings = loadEnv("", ROOT, "");

// With HOME_URL, the function shows another page at `/`, so this one is not built at all.
const hasHomePage = !settings.HOME_URL;

const isSignUpOpen = (settings.SIGN_UP ?? "open").trim().toLowerCase() === "open";

export default defineConfig({
  root: "web",
  appType: "mpa",
  define: {
    "import.meta.env.IS_SIGN_UP_OPEN": isSignUpOpen,
  },
  plugins: [
    react(),
    tailwindcss(),
    serveFunction(hasHomePage),
    hasHomePage ? null : removeHomeBackdrop(),
  ],
  server: {
    proxy: {
      "/v1": "http://localhost:8000",
    },
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rolldownOptions: {
      input: {
        admin: `${ROOT}/web/admin.html`,
        site: `${ROOT}/web/src/site.css`,
        ...(hasHomePage ? { home: `${ROOT}/web/index.html` } : {}),
      },
      output: {
        // server/pages.ts needs the name of site.css.
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
});

/**
 * Vite copies all of web/public, and only the home page uses its backdrop.
 */
function removeHomeBackdrop(): Plugin {
  return {
    name: "remove-home-backdrop",
    apply: "build",
    closeBundle: () => rm(`${ROOT}/dist/home_backdrop.webp`),
  };
}
