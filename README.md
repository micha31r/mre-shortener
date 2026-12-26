# Shortener

A link shortener for your own domain, with an admin page. It runs on Vercel and
keeps its links in Redis.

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

```sh
npm install
npm run dev
npm test
npm run build
```

`npm run dev` serves everything on `http://localhost:5173`. The admin password
is `dev`, and links are kept in memory. Settings in `.env.local` replace the
ones for development.

| Folder | Contents |
| --- | --- |
| `api` | The Vercel function, which answers everything that is not a file. |
| `server` | The code of the function. |
| `web` | The home and admin pages, and the look of pages that a link shows. |
| `dev` | Runs the function in Vite. |

## Deploy your own

1. Fork this repository, and import it as a new project in Vercel.
2. Under **Storage**, add **Upstash for Redis**. This sets the address and token
   of the database.
3. Under **Settings** > **Functions**, choose the region of the database, which
   keeps links fast.
4. Under **Settings** > **Environment Variables**, add `ADMIN_PASSWORD`,
   `SESSION_SECRET` and any optional [setting](#settings).
5. Under **Settings** > **Domains**, add your domain.
6. Redeploy the project, so that it uses the settings.
7. Log in at `/admin` on your domain, and add a link.

## Settings

These are environment variables. Redeploy the project after changing one.

| Name | Value |
| --- | --- |
| `ADMIN_PASSWORD` | The password of the admin page. Changing it logs out every browser. |
| `SESSION_SECRET` | Signs the session cookies. Create one with `openssl rand -base64 32`. |
| `ADMIN_TOTP_SECRET` | Optional. Asks for a code of an authenticator app. Create one with `npm run create-totp-secret`. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | The Redis database. |
| `HOME_URL` | Optional. The address of the [page to show at `/`](#home-page). |
| `TELEMETRY_URL`, `TELEMETRY_KEY` | Optional. The address of the telemetry service, and a service key of its project for this site. |
