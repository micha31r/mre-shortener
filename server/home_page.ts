import type { Environment } from "./app.ts";
import { redirect, respondWithHtml } from "./http.ts";


const TIMEOUT_MILLISECONDS = 3000;

// Vercel's CDN keeps the page and renews it in the background, browsers ask every time.
const CACHE_CONTROL = "public, max-age=0, s-maxage=60, stale-while-revalidate=86400";

/**
 * Shows the page at HOME_URL under the shortener's own address.
 */
export async function openHomePage({ HOME_URL }: Environment): Promise<Response> {
  if (!HOME_URL) {
    return redirect("/admin");
  }

  const page = await fetch(HOME_URL, { signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS) });

  if (!page.ok) {
    throw new Error(`HOME_URL answered with status ${page.status}.`);
  }

  const response = respondWithHtml(await page.text());
  response.headers.set("Cache-Control", CACHE_CONTROL);
  return response;
}
