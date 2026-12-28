const fs = require('fs');
const { chromium } = require('playwright');
const path = require('path');
const root = path.join(__dirname, '..');

// Department text comes from the app, so the PDF and the screen say the same thing.
const src = fs.readFileSync(root + '/src/departments.ts', 'utf8');
const departments = [...src.matchAll(/name: "([^"]+)",\s*short: "[^"]+",\s*step: (\d),[\s\S]*?does: "([^"]+)",\s*check: "([^"]+)"/g)]
  .map(([, name, step, does, check]) => ({ name, step: +step, does, check }));
if (departments.length !== 9) throw Error('expected 9 departments, got ' + departments.length);

const font = w => `@font-face{font-family:"DM Sans";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`${root}/node_modules/@fontsource/dm-sans/files/dm-sans-latin-${w}-normal.woff2`).toString('base64')})}`;
const logo = `<svg width="26" height="22" viewBox="0 0 26 22" fill="#373710"><path d="M7 0h19l-3 6H4zM3.5 8H19l-3 6H8l-4 8H0L5 11z"/></svg>`;

const barlow = `@font-face{font-family:"Barlow Semi Condensed";font-weight:700;src:url(data:font/woff2;base64,${fs.readFileSync(`${root}/node_modules/@fontsource/barlow-semi-condensed/files/barlow-semi-condensed-latin-700-normal.woff2`).toString('base64')})}`;

// ---- flowchart helpers ----
const text = (x, y, lines, cls) => lines.map((l, i) => `<text x="${x}" y="${y + i * 17}" class="${cls}">${l}</text>`).join('');
const box = (x, y, w, h, lines, kind = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" class="box ${kind}"/>` +
  text(x + w / 2, y + h / 2 - (lines.length - 1) * 8.5 + 4.5, lines, 't ' + kind);
const ask = (cx, cy, w, h, lines) =>
  `<path d="M${cx} ${cy - h / 2}L${cx + w / 2} ${cy}L${cx} ${cy + h / 2}L${cx - w / 2} ${cy}Z" class="ask"/>` +
  text(cx, cy - (lines.length - 1) * 8.5 + 4.5, lines, 't');
const arrow = d => `<path d="${d}" class="line" marker-end="url(#a)"/>`;
const tag = (x, y, s) => `<text x="${x}" y="${y}" class="yn">${s}</text>`;

const day = `<svg class="flow" viewBox="0 0 660 560" width="660">
<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5d5d49"/></marker></defs>
${box(80, 4, 220, 40, ['Open the Overview page'], 'start')}
${arrow('M190 44V66')}
${ask(190, 116, 300, 100, ['Is any machine amber,', 'red or offline?'])}
${arrow('M340 116H398')}${tag(368, 108, 'Yes')}
${box(400, 88, 256, 56, ['Tap the department in', 'Semiconductor plant'])}
${arrow('M528 144V168')}
${box(400, 170, 256, 56, ['Maintenance checks', 'the machine on site'])}
${arrow('M528 226V250')}
${box(400, 252, 256, 44, ['Acknowledge the alert'])}
${arrow('M528 296V316H190V336')}
${arrow('M190 166V336')}${tag(208, 190, 'No')}
${ask(190, 392, 320, 110, ['Is this half hour heading', 'above the highest', 'of the month?'])}
${arrow('M350 392H398')}${tag(374, 384, 'Yes')}
${box(400, 364, 256, 56, ['Ask production what', 'can safely wait'])}
${arrow('M528 420V446')}
${box(400, 448, 256, 56, ['Your team switches it.', 'What happens not.'])}
${arrow('M190 447V504')}${tag(208, 472, 'No')}
${box(70, 506, 240, 44, ['Look again next shift'], 'start')}
${arrow('M400 476H360V528H312')}
</svg>`;

const rollout = [
  ['Check', 'The calculator shows the size, price and saving for your bill.', 'Enter your TNB bill in the calculator.', 'A first estimate.'],
  ['Choose', 'The marketplace lists systems, batteries and services.', 'Pick what you want and copy the quote request.', 'One request, ready to send.'],
  ['Survey and quote', 'An installer checks the roof, wiring and load.', 'Give access and share recent bills.', 'A firm price and a system drawing.'],
  ['Apply and install', 'The installer files for Solar ATAP and fits the system.', 'Approve the design and choose the shutdown time.', 'Panels, inverter and meters working.'],
  ['Monitor', 'Your site is set up in the dashboard.', 'Check the department and machine names.', 'Solar, bill and peak demand on one screen.'],
  ['Maintain', 'Panels are cleaned, checked and repaired.', 'Report faults and allow site visits.', 'Panels that keep producing.'],
];
const month = [
  ['Open Demand &amp; bill', 'See the month so far and the highest half hour.'],
  ['Compare the tariffs', 'General against Time of Use.'],
  ['Try a change in What if', 'Pause equipment, or charge the ESS at another time.'],
  ['Agree it with production', 'Only change what can safely stop.'],
  ['Save the report', 'On the Reports page, as CSV or print.'],
];

const foot = n => `<footer><span>I-SOLAR demonstration. Prices are market estimates, not offers. App readings are simulated.</span><span>${n} of 5</span></footer>`;
const head = (title, sub) => `<header>${logo}<b>I-SOLAR</b></header><h1>${title}</h1><p class="sub">${sub}</p>`;

const html = `<!doctype html><meta charset="utf-8"><title>I-SOLAR workflow</title><style>
${[400, 500, 700].map(font).join('')}${barlow}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:"DM Sans",sans-serif;color:#161605;font-size:12.5px;line-height:1.45;-webkit-print-color-adjust:exact}
.page{width:210mm;height:297mm;padding:15mm 15mm 0;position:relative;overflow:hidden;page-break-after:always}
header{display:flex;align-items:center;gap:8px;margin-bottom:9mm}
header b{font-size:16px;font-style:italic}
h1{font-family:"Barlow Semi Condensed";font-size:32px;line-height:1.1;margin-bottom:6px}
h2{font-family:"Barlow Semi Condensed";font-size:20px;margin:8mm 0 3mm}
h2.first{margin-top:0}
table{width:100%;border-collapse:collapse;font-size:12px}
td,th{border-top:1px solid #dedccd;padding:5px 8px 5px 0;text-align:left;font-weight:400}
td{text-align:right;font-weight:700}
.wide td{text-align:left;font-weight:400;padding-block:8px}
.wide thead th{color:#5d5d49;font-size:10.5px}
.wide th small,.wide td small{display:block;color:#5d5d49;font-size:10.5px}
.rules{padding-left:18px}.rules li{margin-bottom:8px}
.small{font-size:11.5px;color:#5d5d49}
.sub{color:#5d5d49;font-size:13.5px;max-width:150mm;margin-bottom:7mm}
footer{position:absolute;left:15mm;right:15mm;bottom:9mm;display:flex;justify-content:space-between;color:#5d5d49;font-size:10px;border-top:1px solid #dedccd;padding-top:8px}
ol{list-style:none}
.roll li{display:grid;grid-template-columns:34px 1fr;gap:12px;position:relative;padding-bottom:4mm}
.roll li:not(:last-child)::before{content:"";position:absolute;left:16px;top:34px;bottom:0;width:2px;background:#c6c89b}
.n{width:34px;height:34px;border-radius:50%;background:#373710;color:#fff;display:grid;place-items:center;font-weight:700;font-size:14px}
.card{background:#f5f4ed;border-radius:14px;padding:12px 14px}
.card h3{font-size:15px;margin-bottom:8px}
.cols{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:12px}
.cols em{display:block;font-style:normal;color:#5d5d49;font-size:10.5px;margin-bottom:2px}
.again{margin-left:46px;color:#a34b00;font-weight:500}
svg.flow{display:block;margin:0 auto}
.box{fill:#f5f4ed}.box.start{fill:#161605}
.ask{fill:#fff;stroke:#373710;stroke-width:1.6}
.t{font-size:13px;font-weight:500;text-anchor:middle;fill:#161605}.t.start{fill:#fff}
.yn{font-size:11.5px;font-weight:700;fill:#a34b00;text-anchor:middle}
.line{fill:none;stroke:#5d5d49;stroke-width:1.6}
.month{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.month li{background:#f5f4ed;border-radius:12px;padding:10px 9px;font-size:11px;color:#5d5d49}
.month b{display:block;color:#161605;font-size:12px;line-height:1.3;margin:7px 0 4px}
.month .n{width:24px;height:24px;font-size:12px}
.line7 li{display:grid;grid-template-columns:30px 46mm 1fr 1fr;gap:12px;align-items:center;position:relative;min-height:17mm}
.line7 li:not(:last-child)::before{content:"";position:absolute;left:14px;top:calc(50% + 15px);height:calc(100% - 30px);width:2px;background:#c6c89b}
.line7 .n{width:30px;height:30px;font-size:13px}
.line7 b{font-size:13.5px}
.line7 span{font-size:11.5px}
.th{display:grid;grid-template-columns:30px 46mm 1fr 1fr;gap:12px;color:#5d5d49;font-size:10.5px;border-bottom:1px solid #dedccd;padding-bottom:5px}
.support li{display:grid;grid-template-columns:46mm 1fr 1fr;column-gap:12px;background:#f5f4ed;border-radius:12px;padding:12px 14px;margin-bottom:8px;align-items:center;font-size:11.5px}
.support b{font-size:13.5px;line-height:1.3}
</style>

<div class="page">
${head('Solar, from first question to monthly savings', 'Six steps for a home, a shop or a factory. I-SOLAR is the one place you go through them.')}
<ol class="roll">${rollout.map(([t, we, you, get], i) => `<li><span class="n">${i + 1}</span><div class="card"><h3>${t}</h3><div class="cols"><div><em>What happens</em>${we}</div><div><em>You do</em>${you}</div><div><em>You get</em>${get}</div></div></div></li>`).join('')}</ol>
<p class="again">Steps 5 and 6 carry on for as long as the panels are up.</p>
${foot(1)}</div>

<!--PRICES-->

<div class="page">
${head('Using it day to day', 'What a supervisor or facilities engineer does with the screen.')}
${day}
<h2>Once a month</h2>
<ol class="month">${month.map(([t, d], i) => `<li><span class="n">${i + 1}</span><b>${t}</b>${d}</li>`).join('')}</ol>
${foot(4)}</div>

<div class="page">
${head('What is watched in a chip factory', 'The demo follows a chip through seven departments, with two more that serve the whole building. Yours are set up to match your factory.')}
<div class="th"><span></span><span>Department</span><span>What happens</span><span>Worth checking</span></div>
<ol class="line7">${departments.filter(d => d.step).map(d => `<li><span class="n">${d.step}</span><b>${d.name}</b><span>${d.does}</span><span>${d.check}</span></li>`).join('')}</ol>
<h2>Serving the whole factory</h2>
<ol class="support">${departments.filter(d => !d.step).map(d => `<li><b>${d.name}</b><span>${d.does}</span><span>${d.check}</span></li>`).join('')}</ol>
${foot(5)}</div>`;

async function prices() {
  const { createServer } = await import(path.join(root, 'node_modules/vite/dist/node/index.js'));
  const vite = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, ws: false } });
  const m = await vite.ssrLoadModule('/src/savings.ts');
  await vite.close();
  return m;
}

(async () => {
  const m = await prices();
  const years = ([a, b]) => `${a.toFixed(1)} to ${b.toFixed(1)} years`;
  const list = (items) => `<table><tbody>${items.map(p => `<tr><th>${p.name}</th><td>${p.price ? m.moneyRange(p.price) + (p.unit ? ' ' + p.unit : '') : 'Price on quote'}</td></tr>`).join('')}</tbody></table>`;
  const of = c => m.products.filter(p => p.category === c);
  const pricePage = `<div class="page">
${head('Price list', `Malaysian market prices, checked ${m.checked}. Systems are installed prices; a panel is the panel only. An installer gives the firm price.`)}
<h2 class="first">Complete systems</h2>${list(of('Complete systems'))}
<h2>Panels and batteries</h2>${list([...of('Panels'), ...of('Batteries')])}
<h2>Quoted for your site</h2><p class="small">${m.products.filter(p => !p.price).map(p => p.name).join(', ')}.</p>
${foot(2)}</div>`;
  const examples = [['Home', 250], ['Home', 600], ['Business', 3000], ['Business', 10000], ['Factory', 30000], ['Factory', 100000]];
  const savingPage = `<div class="page">
${head('What you could save', `Worked out without a battery, using ${m.assume.yield.toLocaleString('en-US')} kWh a year from each kWp. No rebate or tax allowance is taken off.`)}
<table class="wide"><thead><tr><th>Monthly bill</th><th>System</th><th>Installed price</th><th>Saving a year</th><th>Pays back in</th></tr></thead><tbody>${examples.map(([segment, bill]) => { const e = m.estimate({ segment, bill }); return `<tr><th>${m.money(bill)}<small>${segment}</small></th><td>${e.kwp} kWp<small>${e.panels.toLocaleString('en-US')} panels</small></td><td>${m.moneyRange(e.price)}</td><td>${m.money(e.savings)}</td><td>${years(e.payback)}</td></tr>`; }).join('')}</tbody></table>
<h2>Incentives and rules</h2>
<ul class="rules">
<li><b>Solar ATAP</b>, running since 1 January 2026. Homes up to 5 kW single phase or 15 kW three phase. Businesses up to maximum demand, no more than 1 MW. Exported power earns bill credit for the same month.</li>
<li><b>SuRIA Home rebate</b>. RM 600 per kW, up to RM 3,000. Apply by 31 March 2027 while funds last; install by 30 June 2027.</li>
<li><b>Green tax allowance</b> for companies. The 60% allowance for solar alone ends on 31 December 2026. Budget 2027 proposes 100% for solar with battery storage from 2027; it is not law yet.</li>
</ul>
<p class="small">Confirm the current terms with SEDA and MGTC before deciding.</p>
${foot(3)}</div>`;
  const out = html.replace('<!--PRICES-->', pricePage + savingPage);
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent(out);
  await p.evaluate(() => document.fonts.ready);
  console.log('room left above footer (px):', await p.evaluate(() => [...document.querySelectorAll('.page')].map(pg => {
    const f = pg.querySelector('footer').getBoundingClientRect().top;
    return Math.round(f - Math.max(...[...pg.children].filter(c => c.tagName !== 'FOOTER').map(c => c.getBoundingClientRect().bottom)));
  })));
  await p.pdf({ path: process.argv[2] || path.join(root, 'I-SOLAR-Workflow.pdf'), preferCSSPageSize: true, printBackground: true });
  await b.close();
})();
