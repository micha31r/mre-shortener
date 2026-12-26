import type { Account } from "./account.ts";
import type { StoredLink } from "./links.ts";
import type { Redis } from "./redis.ts";


// A sorted set of every slug by the time its link was created. links:<account ID> has the
// ones of an account. The link itself is JSON in link:<slug>.
const SLUGS_KEY = "links";

function getSlugsKeys(owner: string | undefined): string[] {
  return owner === undefined ? [SLUGS_KEY] : [SLUGS_KEY, `${SLUGS_KEY}:${owner}`];
}

function getLinkKey(slug: string): string {
  return `link:${slug}`;
}

export async function findLink(redis: Redis, slug: string): Promise<StoredLink | null> {
  const [json] = await redis.run(["GET", getLinkKey(slug)]);
  return typeof json === "string" ? JSON.parse(json) : null;
}

/**
 * Returns the links of an account from newest to oldest. An admin gets every link.
 */
export async function listLinks(redis: Redis, account: Account): Promise<StoredLink[]> {
  const key = account.is_admin ? SLUGS_KEY : `${SLUGS_KEY}:${account.id}`;
  const [allSlugs] = (await redis.run(["ZRANGE", key, 0, -1, "REV"])) as [string[]];

  // An empty slug is the home page, which is not a link.
  const slugs = allSlugs.filter((slug) => slug !== "");

  if (slugs.length === 0) {
    return [];
  }

  const [links] = (await redis.run(["MGET", ...slugs.map(getLinkKey)])) as [(string | null)[]];
  return links.filter((json) => json !== null).map((json) => JSON.parse(json));
}

/**
 * Saves a new link, unless its slug is taken. Returns whether it was saved.
 */
export async function addLink(redis: Redis, link: StoredLink): Promise<boolean> {
  const [saved] = await redis.run(["SET", getLinkKey(link.slug), JSON.stringify(link), "NX"]);

  if (saved === null) {
    return false;
  }

  const keys = getSlugsKeys(link.owner);
  await redis.run(...keys.map((key) => ["ZADD", key, link.createdAt, link.slug]));
  return true;
}

/**
 * Saves a changed link, unless its new slug is taken. Returns whether it was saved.
 */
export async function replaceLink(
  redis: Redis,
  oldLink: StoredLink,
  link: StoredLink,
): Promise<boolean> {
  if (link.slug === oldLink.slug) {
    await redis.run(["SET", getLinkKey(link.slug), JSON.stringify(link)]);
    return true;
  }

  if (!(await addLink(redis, link))) {
    return false;
  }

  await deleteLink(redis, oldLink);
  return true;
}

export async function deleteLink(redis: Redis, { slug, owner }: StoredLink): Promise<void> {
  await redis.run(
    ["DEL", getLinkKey(slug)],
    ...getSlugsKeys(owner).map((key) => ["ZREM", key, slug]),
  );
}

/**
 * Counts an attempt, and returns whether it is one of the first `most` attempts within
 * `seconds`.
 */
export async function isUnderRateLimit(
  redis: Redis,
  name: string,
  most: number,
  seconds: number,
): Promise<boolean> {
  const key = `rl:${name}`;
  const [count] = await redis.run(["INCR", key], ["EXPIRE", key, seconds, "NX"]);
  return Number(count) <= most;
}
