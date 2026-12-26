import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { serveFunction } from "./dev/serve_function.ts";


export default defineConfig({
  root: "web",
  appType: "mpa",
  plugins: [react(), tailwindcss(), serveFunction()],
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
        admin: `${import.meta.dirname}/web/admin.html`,
        index: `${import.meta.dirname}/web/src/site.css`,
      },
      output: {
        // server/pages.ts needs the name of index.css.
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]",
      },
    },
  },
});
