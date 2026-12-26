import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";

import { findAccount } from "../server/account.ts";


const url = new URL("https://short.example/admin/api/links");

afterEach(() => mock.restoreAll());

function answerWith(body: unknown, status = 200) {
  return mock.method(globalThis, "fetch", async () => Response.json(body, { status }));
}

test("asks the accounts of the same site with the session", async () => {
  const account = { id: "alice", is_admin: false };
  const fetchMock = answerWith(account);
  const headers = {
    cookie: "__Host-session=token",
    "sec-fetch-site": "same-origin",
    "x-other": "1",
  };
  assert.deepEqual(await findAccount(new Request(url, { headers }), url), account);

  const [askedUrl, options] = fetchMock.mock.calls[0].arguments as unknown as [URL, RequestInit];
  assert.equal(String(askedUrl), "https://short.example/v1/account");
  assert.deepEqual(Object.fromEntries(options.headers as Headers), {
    cookie: "__Host-session=token",
    "sec-fetch-site": "same-origin",
  });
});

test("asks over https when the visitor did", async () => {
  const fetchMock = answerWith({});
  const httpUrl = new URL("http://short.example/admin/api/links");
  await findAccount(new Request(httpUrl, { headers: { "x-forwarded-proto": "https" } }), httpUrl);

  const [askedUrl] = fetchMock.mock.calls[0].arguments as unknown as [URL];
  assert.equal(String(askedUrl), "https://short.example/v1/account");
});

test("fails without a session, or when the accounts do not work", async () => {
  answerWith({ detail: "Log in first." }, 401);
  await assert.rejects(findAccount(new Request(url), url), { status: 401 });

  answerWith({}, 500);
  await assert.rejects(findAccount(new Request(url), url), /status 500/);
});
