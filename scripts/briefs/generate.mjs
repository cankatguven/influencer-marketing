/**
 * Builds the sample brief PDFs and their page images in content/briefs.
 *   node scripts/briefs/generate.mjs [campaign-id]
 * Needs Google Chrome. essence-big-lash-energy is the agency's own PDF and is not built here.
 */
import { chromium } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { briefs } from "./content.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
// Lets Node read the app's own TypeScript data with its "@/" and extensionless imports.
registerHooks({
  resolve(specifier, context, next) {
    if (/^(@\/|\.\.?\/)/.test(specifier)) {
      const base = specifier.startsWith("@/")
        ? join(root, "src", specifier.slice(2))
        : resolve(dirname(fileURLToPath(context.parentURL)), specifier);
      for (const path of [base + ".ts", join(base, "index.ts")])
        if (existsSync(path)) return next(pathToFileURL(path).href, context);
    }
    return next(specifier, context);
  },
});
const { cosnovaState } = await import(pathToFileURL(join(root, "src/data/cosnova.ts")));
const state = cosnovaState();

const data = (path, type) =>
  `data:${type};base64,${readFileSync(join(root, path)).toString("base64")}`;
const font = (family, path, style = "normal") =>
  `@font-face{font-family:"${family}";font-style:${style};font-weight:200 800;src:url(${data("node_modules/" + path, "font/woff2")})}`;
const fonts = [
  font("Bricolage", "@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2"),
  font("Manrope", "@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2"),
  font("Instrument", "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2"),
].join("");
const brands = {
  essence: { name: "essence", logo: data("public/brand/cosnova/essence.svg", "image/svg+xml"), display: "Bricolage", weight: 800, spacing: "-.035em", radius: 34 },
  catrice: { name: "Catrice", logo: data("public/brand/cosnova/catrice.png", "image/png"), display: "Instrument", weight: 400, spacing: "-.02em", radius: 2 },
  inao: { name: "INAO by essence", logo: data("public/brand/cosnova/inao.png", "image/png"), display: "Manrope", weight: 700, spacing: "-.045em", radius: 60, logoHeight: 34 },
};

const esc = (text) =>
  text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const eur = (n) => "€" + n.toLocaleString("en-US");
const day = (time, year) =>
  new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", ...(year && { year: "numeric" }) });

function pagesFor(campaign, copy) {
  const tenant = state.tenants.find((t) => t.id === campaign.tenantId);
  const product = tenant.products.find((p) => p.id === campaign.productId);
  const file = campaign.productId.slice(campaign.tenantId.length + 1);
  const image = (name) => data(`public/images/cosnova/${campaign.tenantId}/${name}.jpg`, "image/jpeg");
  const photo = image(file);
  const cover = image("cover-" + file);
  const start = Date.parse(campaign.start);
  const length = Date.parse(campaign.end) - start;
  const at = (share) => start + length * share;
  const phases = [
    ["Selection and seeding", 0, 0.3],
    ["Scripts and approvals", 0.2, 0.55],
    ["Production and content review", 0.45, 0.8],
    ["Publishing and reporting", 0.7, 1],
  ];
  const ugc = campaign.type === "UGC";
  const split = [
    ["Creator fees", 60],
    [ugc ? "Editing and usage rights" : "Paid amplification", 20],
    ["Content production", 10],
    ["Product seeding", 5],
    ["Contingency", 5],
  ];
  const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
  const block = (title, text) => `<section><h3>${title}</h3><p>${esc(text)}</p></section>`;

  return [
    ["cover", "Creator campaign / Creative brief", `
      <h1>${esc(campaign.title)}</h1>
      <p class="lead">${esc(copy.tagline)}</p>
      <div class="cover-photo"><img src="${photo}"></div>
      <dl class="meta"><div><dt>Market</dt><dd>${campaign.market}</dd></div><div><dt>Timing</dt><dd>${day(at(0))} – ${day(at(1), true)}</dd></div><div><dt>Proposed budget</dt><dd>${eur(campaign.budget)}</dd></div></dl>`],
    ["paper", "01 / The challenge", `
      <h2>${esc(copy.challenge)}</h2>
      ${block("Our ambition", copy.ambition)}
      ${block("What success looks like", copy.success)}
      <blockquote><small>The consumer truth</small>${esc(copy.truth)}</blockquote>
      <div class="pair">${block("Who it is for", copy.audience)}${block("How we speak", copy.tone)}</div>`],
    ["tint", "02 / Product spotlight", `
      <h2>${esc(product.name)}</h2>
      <div class="spot"><img src="${photo}"><div>
        <div class="facts"><div><b>€${product.price.toFixed(2)}</b><span>Price in Germany</span></div><div><b class="small">${esc(product.details)}</b><span>Size and range</span></div></div>
        <p>${esc(product.description)}</p></div></div>
      <p class="note">Check every claim, shade name and pack shot against approved brand assets before release.</p>`],
    ["bold", "03 / Creative territory", `
      <h2>Three ways in.</h2>
      <p class="intro">Starting points to make your own. Choose one, combine two, or bring a better idea.</p>
      <div class="wide"><img src="${cover}"></div>
      <div class="routes">${copy.routes.map(([name, text], i) => `<div><i>0${i + 1}</i><div><h3>${esc(name)}</h3><p>${esc(text)}</p></div></div>`).join("")}</div>`],
    ["paper", "04 / Creator direction", `
      <h2>Clear rules. Free hands.</h2>
      ${block("Who we want", copy.who)}
      <div class="deliverable"><small>Each creator delivers</small><b>${esc(campaign.deliverable)}</b></div>
      <div class="pair cards"><div class="do"><h3>Must-haves</h3>${list(copy.musts)}</div><div class="dont"><h3>Please avoid</h3>${list(copy.avoids)}</div></div>`],
    ["tint", "05 / Timing and budget", `
      <h2>The plan in numbers.</h2>
      <div class="plan">${phases.map(([name, from, to]) => `<div><span>${name}<small>${day(at(from))} – ${day(at(to))}</small></span><div class="track"><i style="left:${from * 100}%;width:${(to - from) * 100}%"></i></div></div>`).join("")}</div>
      <div class="total"><b>${eur(campaign.budget)}</b><small>Total indicative budget</small></div>
      <table>${split.map(([name, share]) => `<tr><td>${name}</td><td>${share}%</td><td>${eur((campaign.budget * share) / 100)}</td></tr>`).join("")}</table>
      ${block("Approvals and rights", "Scripts and drafts are approved in dubme before anything goes live. Agree the usage period, territories, paid media rights and exclusivity before contracting.")}`],
  ];
}

const css = (b, look) => `${fonts}
*{box-sizing:border-box;margin:0}@page{size:794px 1123px;margin:0}
body{font:500 19px/1.6 Manrope;color:${look.ink};-webkit-print-color-adjust:exact}
.page{position:relative;width:794px;height:1123px;padding:56px 60px 70px;overflow:hidden;break-after:page;background:#fffaf5;display:flex;flex-direction:column}
.page:last-child{break-after:auto}
.tint{background:${look.a}66}.cover,.bold{background:${look.a}}
header{display:flex;align-items:center;justify-content:space-between;height:24px;margin-bottom:54px}
header img{height:${b.logoHeight ?? 19}px;filter:brightness(0)}header span,small,dt{font-size:11px;font-weight:700;letter-spacing:.09em;text-transform:uppercase}
footer{position:absolute;left:60px;right:60px;bottom:34px;display:flex;justify-content:space-between;font-size:10px;letter-spacing:.04em}
h1,h2,h3,.lead,blockquote,.total b,.facts b,.deliverable b,.routes i{font-family:${b.display};font-weight:${b.weight};letter-spacing:${b.spacing}}
h1{font-size:${b.display === "Instrument" ? 98 : 82}px;line-height:.98;max-width:660px;text-wrap:balance}
h2{font-size:${b.display === "Instrument" ? 64 : 50}px;line-height:1.04;margin-bottom:36px;text-wrap:balance}
h3{font-size:${b.display === "Instrument" ? 28 : 21}px;line-height:1.2;margin-bottom:8px;letter-spacing:-.01em}
section{margin-bottom:28px}ul{padding-left:18px}li{margin-bottom:9px;line-height:1.45}
.lead{font-size:27px;line-height:1.3;margin:22px 0 34px;max-width:560px;letter-spacing:-.01em;${b.display === "Instrument" ? "" : "font-weight:500;"}}
.cover-photo{flex:1;min-height:0;border-radius:${b.radius}px;overflow:hidden;background:${look.b}}
.cover-photo img,.wide img,.spot img{display:block;width:100%;height:100%;object-fit:cover}
.meta{display:flex;gap:44px;padding:28px 0 8px}dd{font-weight:700;font-size:18px;margin-top:3px}
blockquote{margin:14px 0 40px;padding:34px 38px;border-radius:${Math.min(b.radius, 34)}px;background:${look.a};font-size:34px;line-height:1.22}
blockquote small{display:block;font-family:Manrope;margin-bottom:14px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:22px}
.spot{display:grid;grid-template-columns:330px 1fr;gap:34px;align-items:start}.spot img{height:520px;border-radius:${Math.min(b.radius, 34)}px}
.facts{margin-bottom:26px}.facts div{padding:16px 0;border-bottom:1.5px solid ${look.ink}26}.facts b{display:block;font-size:44px;line-height:1.1}.facts .small{font-size:25px;line-height:1.3}.facts span{font-size:13px}
.note{margin-top:38px;padding-top:20px;border-top:1.5px solid ${look.ink}26;font-size:15px}
.intro{margin:-16px 0 26px;max-width:560px}.wide{height:300px;border-radius:${Math.min(b.radius, 34)}px;overflow:hidden;margin-bottom:20px}
.routes>div{display:flex;gap:26px;padding:20px 0;border-bottom:1.5px solid ${look.ink}26}.routes>div:last-child{border:0}.routes i{font-style:normal;font-size:30px;width:48px;line-height:1.1}
.deliverable{padding:26px 30px;margin:6px 0 24px;border-radius:${Math.min(b.radius, 26)}px;background:${look.ink};color:#fffaf5}.deliverable b{display:block;margin-top:8px;font-size:31px;line-height:1.2}
.cards>div{padding:26px 28px;border-radius:${Math.min(b.radius, 26)}px}.cards h3{margin-bottom:16px}.do{background:${look.a}}.dont{border:1.5px solid ${look.ink}40}
.plan>div{display:grid;grid-template-columns:250px 1fr;gap:20px;align-items:center;padding:9px 0}.plan span{font-weight:700;font-size:16px;line-height:1.35}.plan small{display:block;font-weight:500;letter-spacing:0;text-transform:none;font-size:13px}
.track{position:relative;height:24px;border-radius:24px;background:#fffaf5}.track i{position:absolute;inset:0 auto 0 0;border-radius:24px;background:${look.b}}
.total{display:flex;align-items:baseline;gap:18px;margin:34px 0 8px}.total b{font-size:60px;line-height:1.1}
table{width:100%;border-collapse:collapse;margin-bottom:30px}td{padding:11px 0;border-bottom:1.5px solid ${look.ink}1f}td:nth-child(2){width:90px;text-align:right}td:last-child{width:130px;text-align:right;font-weight:700}`;

const only = process.argv[2];
const browser = await chromium.launch({ channel: "chrome" });
for (const [id, copy] of Object.entries(briefs)) {
  if (only && only !== id) continue;
  const campaign = state.campaigns.find((c) => c.id === id);
  const brand = brands[campaign.tenantId];
  const pages = pagesFor(campaign, copy);
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.6 });
  await page.setContent(`<!doctype html><html lang="en"><title>${esc(campaign.title)} · ${brand.name} creative brief</title><style>${css(brand, copy.look)}</style><body>${pages
    .map(([kind, label, html], i) => `<div class="page ${kind}"><header><img src="${brand.logo}"><span>${label}</span></header>${html}<footer><span>ILLUSTRATIVE SAMPLE / NOT AN APPROVED COSNOVA BRIEF</span><b>0${i + 1}</b></footer></div>`)
    .join("")}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.locator(".page").evaluateAll((els) =>
    els.map((el, i) => ({ page: i + 1, over: Math.max(...[...el.children].filter((c) => c.tagName !== "FOOTER").map((c) => c.getBoundingClientRect().bottom)) - el.getBoundingClientRect().top - 1066, wide: el.scrollWidth - 794 }))
      .filter((p) => p.over > 0 || p.wide > 0));
  if (overflow.length) console.warn(id, "content does not fit:", overflow);

  const out = join(root, "content/briefs", id);
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await page.pdf({ path: join(out, "brief.pdf"), width: "794px", height: "1123px", printBackground: true });
  const shots = await page.locator(".page").all();
  for (const [i, shot] of shots.entries())
    await sharp(await shot.screenshot()).webp({ quality: 82 }).toFile(join(out, `${i + 1}.webp`));
  console.log(id, shots.length, "pages");
  await page.close();
}
await browser.close();
