# I-SOLAR | Industrial energy management demo

Open **I-Solar.html** in Chrome or Edge for the offline presentation. The self-contained file needs no server, accounts or network connection. Use a browser window at 100% zoom. The demo has no real equipment connection. Its profile is a local demo identity and provides no authentication.

## Build from source

Use Node.js 24 with npm. In the extracted project folder run

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Stop with Ctrl+C. Run `npm test` for the TypeScript check and `npm run build` for a new standalone `dist/index.html`. The source index.html is the Vite entry point. Keep the generated HTML intact when copying it.

## Presentation walkthrough

1. Start in Settings → Reset demo. Factory A begins at 14:32 on 23 December 2026 with one critical compressor, one warning pump and an offline cooling tower.
2. In Overview, inspect the status cards, 24-hour load, site comparison and events. Hover a chart or focus it and press the arrow keys. Use the panel buttons to make room for the twin.
3. Choose Digital twin. Drag to orbit, Shift-drag or right-drag to pan, scroll or use +/− to zoom. Choose Reset view to return. With canvas focus use left/right, +/− and Home. Select a marker, building or equipment row. Close the drawer to keep focus. Try 2D, conceptual Flow, expand and Factory B. A building selects its representative equipment.
4. Search Equipment or filter Sites. Acknowledge an alarm under Alerts and review the history. Acknowledgement marks an event reviewed while the underlying simulated condition remains visible.
5. Compare periods, sites and machines in Analytics. Reports supports today or month-to-date. Choose a scope before exporting CSV or printing. Pause updates to keep figures fixed while comparing an export to the screen.
6. Change the estimated RM/kWh rate in Settings and click outside the field. Pause and resume from the top bar. Reload to check settings and acknowledgements. Local storage depends on browser policy and file location. Reset clears the saved preferences and acknowledgements.

## Model and data conventions

The simulation advances four seconds per tick. Demand is gross equipment draw. Solar generation is tracked separately. Energy integrates the 4-second samples in kWh. Offline devices contribute zero in this demo. Cost uses gross kWh times the single demo rate, excluding solar credits, taxes and demand charges. The peak is the maximum of 15-minute samples. Charts include the current partial interval. The solar percentage compares generation with gross site consumption, without proving self-consumption. Trend arrows compare with the same simulated time yesterday.

- `src/data.ts` holds fictional readings, event seeds, units, time and energy calculations.
- `src/models.ts` maps each site to a model and each equipment ID to a named mesh or parent node, a sensor index and a world-space hotspot. The demo uses twelve mappings per site, each with an exterior and an interior marker. Keep the asset order for the flow view and fallback schematic.
- `src/layout.ts` describes the fictional site in metres. `src/factory.ts` turns it into shaded Babylon.js meshes and `src/Plan.tsx` draws the same list from above, so the 3D and 2D views match. `src/textures.ts` paints surface textures at run time.
- The interface typeface is Barlow (SIL Open Font License), embedded from the `@fontsource` packages.
- `src/factory.ts` merges meshes by material and equipment slot. `src/Twin.tsx` handles Babylon.js, camera, picking, overlay projection, conceptual flow and the SVG fallback. Rendering is requested on interaction and resize. Pixel density is capped at 1.5.
- `src/interior.ts` is the cutaway floor with the turret, linear pick-and-place and hybrid ATE handlers and the battery room. Battery power and charge follow a fixed daily schedule and are not counted in demand or cost.
- `src/attendance.ts` and `src/Attendance.tsx` are the optional attendance add-on: fictional staff, simulated fingerprint and NFC card punches, a daily roster and CSV export. It reads no real biometrics or cards.
- `src/main.tsx` provides the dashboard, filters, event history, reports and settings.

For an external model, place a GLB or glTF file and its dependencies under `public/models/`. For example, append the following in models.ts, adjusting the values for the surveyed layout.

```ts
models[0].url = "/models/factory-a.glb"
models[0].scale = 1
models[0].span = 120
models[0].center = [0, 3, 0]
models[0].assets[0] = {
  equipmentId: "A-COMP-01", node: "Compressor_01",
  sensor: 0, position: [-18, 4, 9]
}
```

Use a right-handed, Y-up scene with one world unit per metre. Use scale 1 for metre-authored glTF. Set the uniform scale for other authoring units. Verify dimensions against a known measurement. Give each selectable machine a distinct node. Update all positions in metres after scaling. Set models[1] and models[2] independently. Empty URLs select procedural geometry. Serve external assets over HTTP through Vite and keep models on the same origin. These future assets are not embedded in the offline HTML. Validate file size, dimensions, mapping and performance with each actual plant model. With an external model, the 2D view falls back to a schematic derived from hotspots.

Real telemetry, secure backend, authentication, permissions, tenant isolation, electrical safety validation, deployment and hardware testing remain future engineering work.

## Version 5

- Light theme by default with a Dark switch; `src/style.css` holds both token sets.
- `src/Overview.tsx` is the overview, `src/Bill.tsx` the demand and bill page, `src/Search.tsx` the Ctrl/Cmd+K search, `src/ui.tsx` the shared charts.
- `src/tariff.ts` holds the TNB rates, demand and bill calculations. Rates are from third-party guides: check them against TNB before quoting. Demand and bill use grid import (load less solar plus battery charge). The Overview and Reports cost figures still use the flat rate in Settings.
- The battery charges 09:00 to 14:00 and discharges 14:00 to 19:00.
- The font is DM Sans (SIL Open Font License), embedded at build time.

## Version 6

- **Replay.** The twin's slider plays back the last 24 hours. Sun, night lighting, alerts, ESS level and readings follow it (`src/motion.ts`).
- **Movement.** Fans, turrets, pick heads, conveyors, a robot arm, people and a truck move in 3D and 2D. A stopped or offline machine holds still. The wind button stops all movement, and it starts off when the system asks for reduced motion.
- **ESS container.** The battery storage is now drawn and named as a containerised energy storage system; the inside view shows it cut open.
- **What if.** `src/WhatIf.tsx` re-prices the month with equipment paused from 2pm to 10pm, or the ESS charged overnight. Nothing is switched.
- **Bill.** `src/tariff.ts` now follows TNB's published calculator (mytnb.com.my/tariff, `js/rates.js`, read 28 December 2026): adds the monthly fuel adjustment and the 1.6% levy.
- **Tests.** `npm test` checks types and 12 model and billing tests. `npm run test:ui` builds, then runs 13 browser checks (needs Playwright with Chromium).

## Version 7

- **Semiconductor plant** is the new name of the digital twin.
- **Departments** (`src/departments.ts`): seven steps of a chip back-end line plus two support areas, each with its own room, machines, load, energy and cost. Six line machines were added per site (ids 36 to 53), so demand, energy and bill figures are higher than in version 6.
- **Front page** (`src/Home.tsx`): opens first. Add `#demo` to the address to go straight to the dashboard. Put contact details in `src/company.ts`.
- **Tests:** `npm test` runs 15 checks; `npm run test:ui` runs 18.

## Version 8

Hosted demo support: see `src/export.tsx`. Inside a frame, exports copy a table and Print is hidden.

## Version 9 (28 December 2026)

- Front page is now a solar marketplace: calculator (`src/savings.ts`), products,
  quote list, example prices and incentives (`src/Home.tsx`, `src/Art.tsx`).
- New dashboard page "Solar & savings" (`src/Solar.tsx`, `src/solar.ts`).
- Colours: dark lime #3F6212, navy #0E1F2F, sun orange #F28518, mist #F2F6E9.
- Simulated solar was about twice a realistic yield. It is now 260 kWp rated at
  about 1,200 kWh per kWp a year, so bill figures differ from version 8.
  Factory A at reset, General tariff: RM 119,424 without solar, RM 106,808 with
  solar, RM 108,949 with solar and ESS. These replace earlier figures.
- Prices are dated market estimates in `src/savings.ts`. Update them there.
- No sellers, payments or accounts exist. A quote is text the visitor copies.
- Handout PDF: `NODE_PATH=$(npm root -g) node tools/handout.cjs`.
- Not tested on a physical phone or on a Mac.


## Version 10 (28 December 2026): landing page restyled

The user gave https://dwell.au as the reference and asked for the same design
and flow. Layout, pacing and colour mood follow it; words, logo and pictures are
our own. This replaces the version 9 front page and colours.

- Pages by plain hash: home, `#build`, `#how`, `#faqs`; `#demo` is the dashboard.
  `src/Home.tsx` is the shell; `src/Front.tsx`, `Build.tsx`, `How.tsx`,
  `Faqs.tsx`, `site.tsx` are the pages and shared parts.
- Colours: deep olive #161605, olive #373710, cream #F5F4ED, pale blue #AAD1EE.
- Type: Fraunces and Fragment Mono (both open licence).
- Pictures are our own Blender renders: `pip install bpy`, then
  `python tools/scenes.py src/photos`. Swap in real project photos by replacing
  the files in `src/photos` under the same names.
- 18 model tests and 20 browser tests passed. Not tested on a physical phone or Mac.
