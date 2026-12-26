import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import type { Connect, Plugin } from "vite";
import { loadEnv } from "vite";

import { createApp } from "../server/app.ts";
import { createMemoryRedis } from "../server/memory_redis.ts";


const DEVELOPMENT_SETTINGS = {
  ADMIN_PASSWORD: "dev",
  SESSION_SECRET: "dev",
};

// Where the files of these addresses are.
const FILES: Record<string, string> = { "/admin": "/admin.html" };
const SOURCE_FILES = {
  ...FILES,
  "/assets/site.css": "/src/site.css",
};

/**
 * Does what Vercel does while developing: opens the home page and the admin page, and
 * answers everything that is not a file with the function. Links are kept in memory.
 */
export function serveFunction(hasHomePage: boolean): Plugin {
  const pages = [...Object.values(FILES), ...(hasHomePage ? ["/index.html"] : [])];
  const handleRequest = createApp({
    environment: { ...DEVELOPMENT_SETTINGS, ...loadEnv("", process.cwd(), "") },
    redis: createMemoryRedis(),
    waitUntil: () => {},
  });

  async function answerWithFunction(
    request: Connect.IncomingMessage,
    response: ServerResponse,
    next: Connect.NextFunction,
  ) {
    if (pages.includes(readPath(request))) {
      return next();
    }

    const answer = await handleRequest(readRequest(request));
    response.writeHead(answer.status, Object.fromEntries(answer.headers));
    response.end(await answer.text());
  }

  return {
    name: "serve-function",
    configureServer(server) {
      server.middlewares.use(serveFiles(SOURCE_FILES));
      return () => server.middlewares.use(answerWithFunction);
    },
    configurePreviewServer(server) {
      server.middlewares.use(serveFiles(FILES));
      return () => server.middlewares.use(answerWithFunction);
    },
  };
}

function serveFiles(files: Record<string, string>): Connect.NextHandleFunction {
  return (request, _response, next) => {
    request.url = files[readPath(request)] ?? request.url;
    next();
  };
}

function readPath(request: IncomingMessage): string {
  return request.url!.split("?")[0];
}

function readRequest(request: Connect.IncomingMessage): Request {
  const hasBody = !["GET", "HEAD"].includes(request.method!);

  // The types do not know `duplex` yet, which a streamed body needs.
  const options: RequestInit & { duplex: "half" } = {
    method: request.method,
    headers: Object.entries(request.headers).map(([name, value]) => [name, String(value)]),
    body: hasBody ? (Readable.toWeb(request) as BodyInit) : undefined,
    duplex: "half",
  };

  // Vite changes `url` from "/" to "/index.html".
  return new Request(`http://${request.headers.host}${request.originalUrl}`, options);
}
