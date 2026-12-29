# i-Solar

Website, customer app, staff screens and EMS 3D (a simulated factory) for a solar installer in Negeri Sembilan.

This is a demo. Names, readings, prices and dates are sample data.

## Run it

Needs Node.js 22 or newer.

```sh
npm ci
npm run site
npm run site:serve
```

Open the address it prints. There are two links to give people: the website at `/`, and the dashboard at `/app/`, where you choose Customer or i-Solar team at sign-in. EMS 3D opens inside both. The I-REC price is in `site/content/irec.json`.

## Where things are

| Folder | What it holds |
|---|---|
| `site/content/` | Text, prices, packages, FAQ and blog, in English, Malay and Chinese |
| `site/src/` | Website, customer app and staff screens |
| `src/` | EMS 3D dashboard (notes in `src/README.md`) |
| `supabase/` | Database rules for the staff screens, not switched on (see `docs/server-plan.md`) |
| `tests/` | Browser and database tests |

## Edit the content

Change the files in `site/content/`, then run `npm run site`.

## Test

```sh
npm run site:test
npm run app:test
```

The browser tests need Playwright with Chromium.
