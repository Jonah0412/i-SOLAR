# i-Solar server plan

Draft, 28 December 2026. No account was created and nothing is online.

**Steps 1 and 2 are written:** the database rules (`supabase/migrations/`), the account function (`supabase/functions/accounts/`) and a staff page that uses them. 13 database tests and 12 staff-page tests pass against Supabase running on a test machine, **not yet against a hosted project**.

## What the server changes

| Today (demo) | With the server |
|---|---|
| Staff changes show only in one browser | All staff see the same data on any phone or computer |
| Passwords are fixed demo words | Each person has a real password |
| Roles only hide screens | The database refuses what a role may not see or change |
| Website form stays on the visitor's device | The request lands in the staff quotation inbox |
| Customer bookings stay on their device | Staff get the booking, the customer sees the confirmation |

## Recommendation

**Supabase** (database, sign-in and file storage in one service), in its **Singapore** region. The website and app stay as they are, on GitHub Pages when you decide to publish. Only the data moves.

Why: it can check the role inside the database for every request, which is what the four staff roles need.

| Other choice | Why not first |
|---|---|
| Google Sheet only | Good for collecting quote requests (already in your brief). No real sign-in or roles. |
| Firebase | Would also work. Its database is less suited to "who may see which customer" rules, in my judgement. |
| Your own server | More to maintain, with no gain at this size. |

## Cost

| Plan | Price | What you get |
|---|---|---|
| Free | US$0 | 500 MB database, 1 GB files, 50,000 monthly users. **Pauses after 1 week without use. No automatic backups.** |
| Pro | From US$25 a month | 8 GB database, 100 GB files, 100,000 monthly users. Never paused. Daily backups kept 7 days. |

Build and test on Free. **Move to Pro before the first real customer.** Source: [Supabase pricing](https://supabase.com/pricing), read 28 December 2026. Prices can change.

Possible extra costs:

- **Sign-in codes by SMS or WhatsApp** are paid per message and need a second provider such as Twilio. Third-party figures put one SMS code to Malaysia at about US$0.26 to 0.39. I could not confirm this on an official page.
- **Email** (sign-in codes, password reset) needs an email sending service and, in practice, a domain. You have no domain yet.
- **WhatsApp links** that a person taps and sends stay free. **Automatic** WhatsApp alerts need the WhatsApp Business Platform, which charges per message.

## Sign-in

- **Staff:** email and password. A second step (authenticator app) for the owner.
- **Customers, first version:** username and password. Staff create the account and send it on WhatsApp, as the staff page already does. No cost per message. Supabase signs people in by email or phone, not by username, so the app will turn a username into an internal address the customer never sees.
- **Customers, later:** phone or email codes. Your brief asks for these, so leaving them for later is a change for you to approve.

## Who may see what

The same rules as the staff page today, now enforced by the database.

| Data | Owner | Sales | Installer | Support | Customer |
|---|---|---|---|---|---|
| Staff names and roles | manage | see | see | see | – |
| Customers | all | see, create | only those on their jobs | see | own record |
| Quotation requests | all | all | – | – | – |
| Bookings | all | – | own jobs, mark done | all | own: request, cancel |
| Alerts | all | – | – | all | own |
| Uploaded bills | see | see | – | – | own: upload, delete |
| Customer's WhatsApp numbers and TNB account | see | – | – | see | own: change |
| Record of who did what | all | customers, quotes | own jobs | customers, bookings, alerts | – |

Uploaded bills are new on the staff side: the demo does not show them to staff. A visitor to the website may only **add** a quotation request, never read one.

## Build order

1. **Database and rules.** Done, see above.
2. **Staff side** on real data, with staff accounts. Done, see "How to switch it on".
3. **Website form** to the quotation inbox, with a spam check. The WhatsApp message stays.
4. **Customer side:** sign-in, bookings, bill upload.
5. **Before real customers:** Pro plan, restore a backup once as a test, update the privacy notice, remove all sample data.
6. **Later:** real solar readings from Huawei FusionSolar, then automatic WhatsApp messages.

Still to change in the code: the customer screens (`site/src/app/data.ts`) and the website quote form. Until then, on a connected app:

- Website requests do **not** reach the staff page yet (step 3).
- Customer accounts can be made, but customers cannot use them yet (step 4). The customer side still shows the sample accounts.
- A new system becomes active when its installation is marked done. There is no button yet to delete a customer.
- Nothing creates alerts until readings are connected.

## How to switch it on

You do steps 1 and 4 yourself in the Supabase dashboard. The commands run in the project folder.

1. Create the project, region **Singapore**.
2. Send the database rules and the account function:

```bash
npx supabase login
```

```bash
npx supabase link
```

```bash
npx supabase db push
```

```bash
npx supabase functions deploy accounts
```

3. In the dashboard, switch off "Allow new users to sign up".
4. Make your own owner account, following `supabase/first-owner.sql`.
5. Put the project URL and the **publishable** key in `site/public/app/config.js`, then run `npm run site`. Never put the secret or `service_role` key there.

Keep `config.js` empty on any copy you show people as a demo: filling it in removes the sample staff accounts.

The staff page hears of other people's changes within a few seconds. Staff sign in with their email; the owner adds them on the Team screen and is shown a temporary password once, which each person can change on the Today screen.

## Safety rules

- Every table has access rules switched on, and a test proves each role is refused what it should be.
- The secret "service role" key never goes into the website or app, or into a chat. Creating accounts runs as a small function on the server.
- The public key in the app is meant to be public. The access rules are what protect the data.

## Still open in the rules

- **Spam:** anyone can send a quote request, as many as they like. Step 3 adds the spam check.
- **Sign-up:** switched off in the local settings. It must also be switched off in the hosted project's dashboard.
- **Deleting a customer:** not built. Their uploaded bills and sign-in must be removed with them, by the account function.
- **Forgotten staff password:** no self-service reset, because that needs email sending. Remove the person and add them again, or reset it in the Supabase dashboard.
- **Owner's second sign-in step:** not enforced yet.

To run the tests (needs Docker):

```bash
npm run db:start
```

```bash
npm run db:test
```

```bash
npm run site
```

```bash
npm run server:test
```

The tests wipe the local database first and refuse to run against a hosted one.

## Privacy (PDPA)

Ask a lawyer to check these. They come from law-firm summaries, not the official text.

- Storing data in Singapore is a transfer outside Malaysia. The [cross-border guideline of April 2025](https://www.mayerbrown.com/en/insights/publications/2025/07/from-legislative-reform-to-practical-guidance-key-amendments-to-malaysias-pdpa-and-the-launch-of-cross-border-transfer-guidelines) sets the allowed grounds. The privacy notice should say where data is kept.
- Since June 2025 a data breach [must be reported to the Commissioner](https://privacymatters.dlapiper.com/2025/03/malaysia-guidelines-issued-on-data-breach-notification-and-data-protection-officer-appointment/).
- A data protection officer is [required](https://cms.law/en/int/legal-updates/guidelines-on-appointment-of-data-protection-officers-in-malaysia) above 20,000 people (10,000 for sensitive data), or for regular and systematic monitoring. Ask whether energy monitoring counts.

## Huawei readings

The FusionSolar "Northbound API" needs its own login, applied for separately, usually by the company or installer administrator. It limits how often you can ask, so the server would fetch readings on a timer and store them. Ask your Huawei contact for this access and its cost. It is not needed for steps 1 to 5.

## What you need to do

1. Decide the customer sign-in (recommended: username and password first).
2. Create the Supabase account yourself. Steps 1 and 2 are ready for it. Choose Singapore: the region cannot be changed later.
3. Decide who the owner account is.
4. Plan for Pro and, later, a domain.
