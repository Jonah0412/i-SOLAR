# i-Solar

Website, customer app, staff screens and a simulated 3D factory for a solar installer in Negeri Sembilan.

This is a demo. Names, readings, prices and dates are sample data.

## Run it

Needs Node.js 22 or newer.

```sh
npm ci
npm run site
npm run site:serve
```

Open the address it prints. The website is at `/`, the customer app at `/app/`, the staff screens at `/app/?staff` and the 3D factory at `/factory/`.

## Where things are

| Folder | What it holds |
|---|---|
| `site/content/` | Text, prices, packages, FAQ and blog, in English, Malay and Chinese |
| `site/src/` | Website, customer app and staff screens |
| `src/` | 3D factory dashboard (notes in `src/README.md`) |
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
