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

Open the address it prints. There are two links to give people: the website at `/`, and the dashboard at `/app/`, where you choose Customer or i-Solar team at sign-in. EMS 3D opens inside both. Team sign-ins check in and out under Attendance (a demo, saved on the device only). The I-REC price is in `site/content/irec.json`.

## Where things are

| Folder | What it holds |
|---|---|
| `site/content/` | Text, prices, packages, FAQ and blog, in English, Malay and Chinese |
| `site/src/` | Website, customer app and staff screens |
| `src/` | EMS 3D dashboard (notes in `src/README.md`) |
| `supabase/` | Database rules for the staff screens, not switched on (see `docs/server-plan.md`) |
| `tests/` | Browser and database tests |

## Update the website

**Without code.** Open [Pages CMS](https://app.pagescms.org), sign in with GitHub and choose this repository. The forms come from `.pages.yml`: products, projects, brochures, and the company and contact settings. Each save is a commit; GitHub then rebuilds the website in a few minutes (`.github/workflows/publish.yml`). The repository owner has to sign in once and install the Pages CMS app. Other editors can be invited there by email.

**With code.** Change the files in `site/content/`, run `npm run site` to check, then push to `main`.

| To change | Where |
|---|---|
| Products (one file each) | `site/content/products/` |
| Projects and demonstrations | `site/content/projects/` |
| Brochures (PDF) | `site/content/documents/`, added by the editor |
| WhatsApp number, enquiry email, company details, analytics ID | `site/content/site.json` |
| Page text in English, Malay and Chinese | `site/content/en.json`, `ms.json`, `zh.json` |
| I-REC price | `site/content/irec.json` |
| Calculator figures | `site/content/calculator.json`; the home tariff is in `src/tnb.ts` |

## Before launch

- Company details: registered name, SSM number, address, opening hours.
- WhatsApp number and the email that receives enquiries. Until one is set, the forms say nothing was sent.
- Real products, brands, datasheets and warranty terms in place of the samples.
- Named installation and manufacturing partners, once agreed.
- Completed projects and photos, with each customer's permission.
- Google Analytics ID, if wanted. Update the privacy notice when it is switched on.
- An engineer's review of the calculator's assumptions, and current TNB tariff and Solar ATAP rules.

## Test

```sh
npm test
npm run site:test
npm run app:test
```

The browser tests need Playwright with Chromium.
