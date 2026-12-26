import { waitUntil } from "@vercel/functions";

import { findAccount } from "../server/account.ts";
import { createApp } from "../server/app.ts";
import { connectRedis } from "../server/redis.ts";


const handleRequest = createApp({
  environment: process.env,
  findAccount,
  redis: connectRedis(process.env),
  waitUntil,
});

export default { fetch: handleRequest };
