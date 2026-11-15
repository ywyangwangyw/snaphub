/**
 * Append Colorful / MAXSUN (and any other complete China AIB SKUs)
 * to official-catalog.json. Only rows with mpn + photo + name.
 *
 *   node scripts/fetch-china-aib.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "sw/web/lib/official-catalog.json");
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function modelFromTitle(title) {
  const m = String(title).match(/RTX\s*™?\s*(50(?:90|80|70\s*Ti|70|60\s*Ti|60|50))/i);
  if (!m) return "";
  return `RTX ${m[1].replace(/\s+/g, " ").toUpperCase().replace("TI", "Ti")}`;
}

function decode(s) {
  return String(s || "")
    .replace(/&#x2122;|&trade;|™/gi, "")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanColorfulTitle(title) {
  return decode(title).replace(/\s*\([^)]*\)\s*$/, "").trim();
}

async function get(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html,application/json,*/*" },
    redirect: "follow",
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, url: res.url, text };
}

function complete(row) {
  return Boolean(row.mpn && row.imageUrl && row.nameEn);
}

const existing = JSON.parse(readFileSync(OUT, "utf8"));
const rows = Array.isArray(existing.products) ? [...existing.products] : [];
const seenMpn = new Set(rows.map((r) => String(r.mpn).replace(/[\s_\-]/g, "").toUpperCase()));
const seenName = new Set(rows.map((r) => `${r.maker}|${r.nameEn}`.toUpperCase()));

function add(row) {
  if (!complete(row)) return false;
  const nk = String(row.mpn).replace(/[\s_\-]/g, "").toUpperCase();
  const nameKey = `${row.maker}|${row.nameEn}`.toUpperCase();
  if (seenMpn.has(nk) || seenName.has(nameKey)) return false;
  seenMpn.add(nk);
  seenName.add(nameKey);
  rows.push(row);
  return true;
}

function row(partial) {
  return {
    nameZh: null,
    urlZh: null,
    locale: "en",
    model: modelFromTitle(partial.nameEn || ""),
    ...partial,
  };
}

async function fetchColorful() {
  const all = [];
  for (let page = 1; page <= 20; page++) {
    const pageRes = await get(
      `https://www.colorfulgroup.com/en/Home/GetProductPageList?mid=102&pageIndex=${page}&pageSize=50`,
    );
    const json = JSON.parse(pageRes.text);
    const data = json.data || [];
    all.push(...data);
    if (all.length >= (json.total || 0) || data.length === 0) break;
  }
  const series = all.filter((p) => /RTX\s*50/i.test(p.title) && p.picurl);
  let n = 0;
  for (const p of series) {
    const name = cleanColorfulTitle(p.title);
    const image = new URL(p.picurl, "https://www.colorfulgroup.com").href;
    const maker = "COLORFUL";
    if (
      add(
        row({
          maker,
          nameEn: name.startsWith("iGame") ? `Colorful ${name}` : name,
          mpn: name,
          urlEn: `https://www.colorfulgroup.com/en/home/product?id=${p.id}&mid=102`,
          urlZh: "https://www.colorful.cn/home/product_list?mid=102",
          imageUrl: image,
          source: "colorfulgroup.com",
        }),
      )
    )
      n++;
  }
  console.log(`COLORFUL/COLORFIRE +${n} (from ${series.length} official 50-series)`);
}

async function fetchMaxsun() {
  const list = await get("https://www.maxsun.com/collections/graphics-card/products.json?limit=250");
  const products = JSON.parse(list.text).products || [];
  const series = products.filter((p) => /RTX\s*50|RTX50/i.test(p.title));
  let n = 0;
  for (const p of series) {
    const name = decode(p.title).replace(/^MS[-\s]*/i, "MS-");
    const mpn = name.replace(/\s+/g, " ").trim();
    const image =
      (p.images || []).map((i) => i.src).find((u) => u && !/box/i.test(u)) || p.images?.[0]?.src;
    if (
      add(
        row({
          maker: "MAXSUN",
          nameEn: mpn.replace(/^MS-/, "MAXSUN "),
          mpn,
          urlEn: `https://www.maxsun.com/products/${p.handle}`,
          urlZh: "https://www.maxsun.com.cn/product/vga/product_nv/",
          imageUrl: image,
          source: "maxsun.com",
        }),
      )
    )
      n++;
  }
  console.log(`MAXSUN +${n} (from ${series.length} official 50-series)`);
}

await fetchColorful();
await fetchMaxsun();

const payload = {
  fetchedAt: new Date().toISOString(),
  sources: [
    ...(existing.sources || []),
    "https://www.colorfulgroup.com/en/home/productlist?mid=102 (official Colorful / Colorfire / iGame)",
    "https://www.maxsun.com/collections/graphics-card (official MAXSUN Shopify)",
  ],
  products: rows.sort(
    (a, b) =>
      String(a.model).localeCompare(String(b.model), undefined, { numeric: true }) ||
      String(a.maker).localeCompare(String(b.maker)) ||
      String(a.nameEn).localeCompare(String(b.nameEn)),
  ),
};

writeFileSync(OUT, JSON.stringify(payload, null, 2) + "\n");
const byMaker = Object.fromEntries(
  [...new Set(rows.map((r) => r.maker))].map((m) => [m, rows.filter((r) => r.maker === m).length]),
);
console.log(`wrote ${rows.length} complete official products → ${OUT}`);
console.log(byMaker);
