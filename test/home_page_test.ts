import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";

import { startSite } from "./helpers.ts";


const HOME_URL = "https://home.example/";

let answer: () => Promise<Response>;
let requestedUrls: string[];

beforeEach(() => {
  requestedUrls = [];
  answer = async () => new Response("<h1>Home</h1>", { headers: { "X-Robots-Tag": "noindex" } });
  mock.method(console, "error", () => {});
  mock.method(globalThis, "fetch", (url: string) => {
    requestedUrls.push(url);
    return answer();
  });
});

afterEach(() => mock.restoreAll());

test("shows the page at HOME_URL, which the CDN keeps and search engines may show", async () => {
  const site = startSite({ HOME_URL });

  for (const path of ["/", "/?code=card", "/api?__path="]) {
    const response = await site.request(path);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "<h1>Home</h1>");
    assert.deepEqual(Object.fromEntries(response.headers), {
      "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=86400",
      "content-type": "text/html; charset=utf-8",
    });
  }

  assert.deepEqual(requestedUrls, [HOME_URL, HOME_URL, HOME_URL]);
});

test("shows an error that is not kept when the page cannot be fetched", async () => {
  const site = startSite({ HOME_URL });
  const failures = [
    async () => new Response("Not found", { status: 404 }),
    async () => {
      throw new TypeError("fetch failed");
    },
  ];

  for (const failure of failures) {
    answer = failure;
    const response = await site.request("/");
    assert.equal(response.status, 500);
    assert.match(await response.text(), /Something went wrong/);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.match(response.headers.get("x-robots-tag")!, /noindex/);
  }
});

test("has no page of its own next to the one at HOME_URL", async () => {
  const response = await startSite({ HOME_URL }).request("/index.html");
  assert.equal(response.status, 404);
  assert.match(await response.text(), /Link not found/);
});

test("reserves the addresses of the home page's files", async () => {
  for (const slug of ["index.html", "home_backdrop.webp"]) {
    await assert.rejects(
      startSite().createLink({ slug, url: "https://example.com" }),
      /The website itself uses this address/,
    );
  }
});

test("opens the admin page without HOME_URL", async () => {
  const response = await startSite().request("/");
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "/admin");
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(requestedUrls, []);
});
