# Shortener

A link shortener for your own domain, with an admin page. It runs on Vercel, and
keeps its links in Redis and its accounts in Postgres.

| Address | What it shows |
| --- | --- |
| `example.com/<address>` | Opens a short link. |
| `example.com/admin` | Where the links are managed. |
| `example.com` | The home page, or [a page of your choice](#home-page). |

## Short links

An address can have several parts, such as `talks/2026`, and its case does not
matter. An empty address gets five random characters.

| Option | What it does |
| --- | --- |
| Share codes | Names the places where a link is shared. `example.com/in?code=poster` opens the same page as `example.com/in`, and is counted as `poster`. A code works without being saved. |
| UTM links | Copies the link with `utm_source` and other UTM tags. |
| Custom preview | Replaces the title, description or image that chat apps show. The destination fills in the rest. |
| Expiry | Shows "This link has expired" from a date and time on. |
| Password | Asks visitors for a password, and keeps the destination out of the preview. |

All parameters of a visit are passed on to the destination, except for `code`.

## Accounts

Logging in, passkeys and the authenticator app come from the
[auth library](https://github.com/micha31r/mre-core/tree/main/auth). Everyone
who signs up has their own links, and an [admin](#admins) can change all of
them.

## Statistics

Opened links and views of the home page can be sent to the
[telemetry service](https://github.com/micha31r/mre-telemetry), which counts
them. To use it, set `TELEMETRY_URL` and `TELEMETRY_KEY`. A visit is sent after
the visitor has the response, so links work the same when the service cannot be
reached.

| Item | Sent for |
| --- | --- |
| `link.opened` | A person who opened a link, or unlocked one with a password. |
| `page.viewed` | A view of the home page, with the tag `path`. |

Both have these tags, if they are known:

| Tag | Value |
| --- | --- |
| `link` | The link's address, such as `talks/2026`. |
| `source` | The first of these: the share code, `utm_source` or a similar parameter, the name of the referrer, the app whose browser was used, the ad platform of a click ID, or `Direct`. |
| `code` | The share code. |
| `medium`, `campaign`, `term`, `content` | The UTM tags. |
| `referrer` | The site that the visitor came from. |
| `country` | The visitor's country. |

To see one link in the telemetry service, filter by its tag, such as
`link:talks/2026`, and group by another tag.

## Home page

A page about the shortener shows at `/`. To show your own instead, set
`HOME_URL` to its address, such as `https://home.example.com`. Visitors stay on
your domain, and Vercel's CDN keeps the page and renews it at most once a
minute.

Use a page that you control. It shares its address with the admin page, so its
scripts can change your links while you are logged in. It needs the following:

- Absolute addresses for its files, such as
  `https://home.example.com/assets/photo.png`.
- The header `Access-Control-Allow-Origin: *` on its fonts and module scripts.
- Files that stay available after a change, because the CDN can show the earlier
  page once more. CSS inside the HTML always fits the page.
- This script, to count its views:

  ```html
  <script>
    navigator.sendBeacon(`/api/home_viewed${location.search}`, document.referrer);
  </script>
  ```

## Develop

You need Node 24, [uv](https://docs.astral.sh/uv/) and a Postgres database for
the accounts. Copy `.env.example` to `.env.local`, set `DATABASE_URL`, and
create the tables:

```sh
uv sync --group development
uv run python -m mre_auth.print_tables | psql "<your DATABASE_URL>"
```

Start the accounts, and then the rest in another terminal:

```sh
uv run --env-file .env.local uvicorn api.accounts:app
```

```sh
npm install
npm run dev
```

`npm run dev` serves everything on `http://localhost:5173`, and keeps links in
memory. Signing up sends an email, so set the
[settings](#settings) for emails as well. For passkeys, set `PASSKEY_RP_ID` to
`localhost` and `PASSKEY_ORIGIN` to `http://localhost:5173`.

`npm test` runs the tests, and `npm run build` builds the site into `dist`.

| Folder | Contents |
| --- | --- |
| `api` | The Vercel functions. `accounts.py` answers `/v1`, and `index.ts` everything else that is not a file. |
| `server` | The code of `index.ts`. |
| `web` | The home and admin pages, and the look of pages that a link shows. |
| `dev` | Runs `index.ts` in Vite. |

## Deploy your own

1. Fork this repository, and import it as a new project in Vercel.
2. Under **Storage**, add **Upstash for Redis** and **Neon**. This sets the
   addresses and tokens of both databases.
3. Create the tables of the accounts. Run this in a clone of your fork, and
   paste what it prints into Neon's SQL editor:

   ```sh
   uv run python -m mre_auth.print_tables
   ```

4. Under **Settings** > **Functions**, choose the region of the databases, which
   keeps links fast.
5. Under **Settings** > **Environment Variables**, add the other
   [settings](#settings).
6. Under **Settings** > **Domains**, add your domain.
7. Redeploy the project, so that it uses the settings.
8. Sign up at `/admin` on your domain, and add a link.

To keep the shortener to yourself, set `SIGN_UP` to `closed` and redeploy. Nobody
else can sign up then, and the home page leads to this guide instead of the
login. You still log in at `/admin`.

### Admins

Mark an account as an admin in the database, such as in Neon's SQL editor:

```sql
UPDATE accounts SET is_admin = true WHERE email = 'you@example.com';
```

## Settings

These are environment variables. Redeploy the project after changing one.

| Name | Value |
| --- | --- |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | The Redis database. |
| `DATABASE_URL` | The Postgres database. |
| `APP_NAME` | The name in emails and authenticator apps, such as `Shortener`. |
| `EMAIL_FROM` | The sender of emails, such as `Shortener <hi@example.com>`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` | The server that sends the emails. |
| `PASSKEY_RP_ID` | Your domain, such as `example.com`. |
| `PASSKEY_ORIGIN` | The address of your site, such as `https://example.com`. |
| `SIGN_UP` | Optional. `closed` stops new accounts, and hides the login on the home page. |
| `HOME_URL` | Optional. The address of the [page to show at `/`](#home-page). |
| `TELEMETRY_URL`, `TELEMETRY_KEY` | Optional. The address of the telemetry service, and a service key of its project for this site. |
