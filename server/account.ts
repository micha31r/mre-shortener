import { RequestError } from "./http.ts";


const TIMEOUT_MILLISECONDS = 5000;

/**
 * The account that a request comes from, as api/accounts.py describes it.
 */
export type Account = {
  id: string;
  is_admin: boolean;
};

export type FindAccount = (request: Request, url: URL) => Promise<Account>;

/**
 * Asks api/accounts.py, on the same site, whose session the request has.
 */
export const findAccount: FindAccount = async (request, url) => {
  const headers = new Headers();

  // The second one says whether the request came from another site.
  for (const name of ["cookie", "sec-fetch-site"]) {
    const value = request.headers.get(name);

    if (value !== null) {
      headers.set(name, value);
    }
  }

  const address = new URL("/v1/account", url.origin);

  // A redirect from http to https would lose the cookie.
  if (request.headers.get("x-forwarded-proto") === "https") {
    address.protocol = "https:";
  }

  const response = await fetch(address, {
    headers,
    signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS),
  });

  if (response.status === 401 || response.status === 403) {
    throw new RequestError(response.status, "Log in first.");
  }

  if (!response.ok) {
    throw new Error(`The accounts answered with status ${response.status}.`);
  }

  return (await response.json()) as Account;
};
