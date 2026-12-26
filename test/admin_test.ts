import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";

import type { Link, LinkInput } from "../server/links.ts";
import { ADMIN, ALICE, BOB, NOW, startSite } from "./helpers.ts";
import type { Site } from "./helpers.ts";


let site: Site;

beforeEach(() => {
  site = startSite();
});

describe("logging in", () => {
  test("every request needs a session", async () => {
    for (const [method, route] of [
      ["GET", "links"],
      ["POST", "links"],
      ["PUT", "links?slug=x"],
      ["DELETE", "links?slug=x"],
      ["GET", "page_preview?url=https://example.com"],
      ["GET", "image_info?url=https://example.com"],
    ]) {
      assert.equal((await site.requestApi(method, route)).status, 401, `${method} ${route}`);
    }

    site.logIn(ALICE);
    assert.equal((await site.requestApi("GET", "links")).status, 200);
  });

  test("refuses a change from another site", async () => {
    site.logIn(ALICE);

    for (const headers of [{ origin: "https://evil.example" }, { origin: "null" }]) {
      const response = await site.request("/admin/api/links", { method: "POST", headers });
      assert.equal(response.status, 403);
    }
  });

  test("an account can only load a number of previews at once", async () => {
    const route = "page_preview?url=ftp://example.com";
    site.logIn(ALICE);

    for (let count = 0; count < 60; count += 1) {
      assert.equal((await site.requestApi("GET", route)).status, 400);
    }

    assert.equal((await site.requestApi("GET", route)).status, 429);
    site.logIn(BOB);
    assert.equal((await site.requestApi("GET", route)).status, 400);
  });

  test("an account has its own links, and an admin has all", async () => {
    async function listSlugs() {
      const response = await site.requestApi("GET", "links");
      return ((await response.json()) as { links: Link[] }).links.map(({ slug }) => slug);
    }

    await site.createLink({ slug: "alice", url: "example.com" });
    site.logIn(BOB);
    await site.createLink({ slug: "bob", url: "example.com" });
    assert.deepEqual(await listSlugs(), ["bob"]);

    const input = { slug: "bobs", url: "example.com/bob" };
    assert.equal((await site.requestApi("PUT", "links?slug=alice", input)).status, 404);
    assert.equal((await site.requestApi("DELETE", "links?slug=alice")).status, 404);
    assert.equal((await site.request("/alice")).status, 302);

    // The link still belongs to Alice after an admin moves it.
    site.logIn(ADMIN);
    assert.deepEqual((await listSlugs()).sort(), ["alice", "bob"]);
    const moved = { slug: "moved", url: "example.com" };
    assert.equal((await site.requestApi("PUT", "links?slug=alice", moved)).status, 200);
    site.logIn(ALICE);
    assert.deepEqual(await listSlugs(), ["moved"]);
    assert.equal((await site.requestApi("DELETE", "links?slug=moved")).status, 200);
    assert.deepEqual(await listSlugs(), []);
  });
});

describe("saving a link", () => {
  test("keeps every option, and never sends the password", async () => {
    const input = {
      slug: "talk",
      url: "https://example.com/",
      note: "Slides",
      codes: ["Poster", "poster", "LinkedIn Bio", "bad code!", ""],
      utms: [
        { source: "linkedin", medium: "social", campaign: "launch 2026", content: "bio" },
        { source: "linkedin", medium: "social", campaign: "launch 2026", content: "bio" },
        { source: "newsletter<script>", medium: "" },
        { source: "", medium: "email" },
      ],
      preview: { title: " My talk ", image: "cdn.example.com/a.png" },
      expiresAt: NOW + 1000,
      hasPassword: true,
      password: "open sesame",
    };
    const saved = {
      slug: "talk",
      url: "https://example.com/",
      note: "Slides",
      codes: ["poster", "linkedin-bio", "bad-code"],
      utms: [
        { source: "linkedin", medium: "social", campaign: "launch 2026", content: "bio" },
        { source: "newsletterscript" },
      ],
      preview: { title: "My talk", image: "https://cdn.example.com/a.png" },
      expiresAt: NOW + 1000,
      createdAt: NOW,
      updatedAt: NOW,
      hasPassword: true,
    };
    assert.deepEqual(await site.createLink(input), saved);

    const response = await site.requestApi("GET", "links");
    assert.deepEqual(await response.json(), { links: [saved] });
  });

  test("removes the options that are taken away", async () => {
    await site.createLink({
      slug: "talk",
      url: "https://example.com/",
      note: "Slides",
      codes: ["poster"],
      utms: [{ source: "x" }],
      preview: { noImage: true, image: "https://ignored.example/a.png" },
      expiresAt: NOW + 1000,
      hasPassword: true,
      password: "open sesame",
    });
    assert.deepEqual((await site.readStoredLink("talk")).preview, { noImage: true });

    const input = { slug: "talk", url: "https://example.com/", codes: [], preview: {} };
    await site.requestApi("PUT", "links?slug=talk", input);
    assert.deepEqual(await site.readStoredLink("talk"), {
      slug: "talk",
      url: "https://example.com/",
      owner: "alice",
      createdAt: NOW,
      updatedAt: NOW,
    });
  });

  test("a blank address gets a random one, or stays the same", async () => {
    const { slug } = await site.createLink({ url: "example.com" });
    assert.match(slug, /^[a-z2-9]{5}$/);

    const input = { slug: "", url: "https://example.com/new" };
    const response = await site.requestApi("PUT", `links?slug=${slug}`, input);
    assert.equal(((await response.json()) as Link).slug, slug);
  });

  test("refuses what cannot work", async () => {
    await site.createLink({ slug: "taken", url: "example.com" });

    const refused: [status: number, input: Partial<LinkInput>][] = [
      [409, { slug: "TAKEN", url: "example.com" }],
      [400, { slug: "admin/x", url: "example.com" }],
      [400, { slug: "robots.txt", url: "example.com" }],
      [400, { slug: "has space", url: "example.com" }],
      [400, { slug: "a//b", url: "example.com" }],
      [400, { slug: "a".repeat(101), url: "example.com" }],
      [400, { slug: "ok", url: "" }],
      [400, { slug: "ok", url: "google" }],
      [400, { slug: "ok", url: "javascript:alert(1)" }],
      [400, { slug: "ok", url: "ftp://example.com" }],
      [400, { slug: "ok", url: "user:password@example.com" }],
      [400, { slug: "ok", url: "example.com", hasPassword: true }],
      [400, { slug: "ok", url: "example.com", preview: { image: "nope" } }],
    ];

    for (const [status, input] of refused) {
      const response = await site.requestApi("POST", "links", input);
      assert.equal(response.status, status, JSON.stringify(input));
    }
  });

  test("moves a link to a new address, unless that is taken", async () => {
    await site.createLink({ slug: "one", url: "example.com/1" });
    await site.createLink({ slug: "two", url: "example.com/2" });
    const input = { slug: "two", url: "example.com/1" };
    assert.equal((await site.requestApi("PUT", "links?slug=one", input)).status, 409);
    assert.equal((await site.request("/one")).status, 302);

    const freeInput = { ...input, slug: "three" };
    assert.equal((await site.requestApi("PUT", "links?slug=one", freeInput)).status, 200);
    assert.equal((await site.request("/one")).status, 404);
    assert.equal((await site.request("/three")).status, 302);
    assert.equal((await site.requestApi("PUT", "links?slug=one", input)).status, 404);
  });

  test("deletes a link", async () => {
    await site.createLink({ slug: "bye", url: "example.com" });
    assert.equal((await site.requestApi("DELETE", "links?slug=bye")).status, 200);
    assert.equal((await site.request("/bye")).status, 404);
    const response = await site.requestApi("GET", "links");
    assert.deepEqual(await response.json(), { links: [] });
  });
});
