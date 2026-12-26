import { respondWithHtml } from "./http.ts";


const TIMEOUT_MILLISECONDS = 3000;

// Vercel's CDN keeps the page and renews it in the background, browsers ask every time.
const CACHE_CONTROL = "public, max-age=0, s-maxage=60, stale-while-revalidate=86400";

/**
 * Shows the page at another address under the shortener's own address.
 */
export async function openHomePage(address: string): Promise<Response> {
  const page = await fetch(address, { signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS) });

  if (!page.ok) {
    throw new Error(`HOME_URL answered with status ${page.status}.`);
  }

  const response = respondWithHtml(await page.text());
  response.headers.set("Cache-Control", CACHE_CONTROL);
  return response;
}
