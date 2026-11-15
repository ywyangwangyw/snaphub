/**
 * Build the official AIB catalog. Every row must have a manufacturer part
 * number AND a product photo — incomplete SKUs are dropped.
 *
 *   node scripts/fetch-official-aib.mjs
 *
 * Sources:
 *   - MSI de-store Shopify (SKU 912-V… + image)
 *   - ASUS series filter scrape (scripts/asus-official-scrape.json) + Icecat
 *   - Gigabyte Icecat probe of official GV-N… codes + official product pages
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "sw/web/lib/official-catalog.json");
const ASUS_SCRAPE = join(ROOT, "scripts/asus-official-scrape.json");
const GIGA_SCRAPE = join(ROOT, "scripts/gigabyte-official-scrape.json");

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

async function shopifyProducts(host, query) {
  const api = `https://${host}/api/2024-01/graphql.json`;
  const gql = `query($q:String!,$n:Int!,$c:String){
    products(first:$n, query:$q, after:$c){
      pageInfo{hasNextPage endCursor}
      edges{node{title handle onlineStoreUrl
        images(first:1){edges{node{url}}}
        variants(first:1){edges{node{sku}}}}}
    }}`;
  const items = [];
  let cursor = null;
  for (;;) {
    const res = await fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": UA },
      body: JSON.stringify({ query: gql, variables: { q: query, n: 50, c: cursor } }),
    });
    if (!res.ok) throw new Error(`${host} ${res.status}`);
    const data = await res.json();
    const conn = data.data.products;
    for (const e of conn.edges) {
      const n = e.node;
      items.push({
        title: n.title,
        handle: n.handle,
        url: n.onlineStoreUrl,
        sku: n.variants?.edges?.[0]?.node?.sku ?? null,
        image: n.images?.edges?.[0]?.node?.url ?? null,
      });
    }
    if (!conn.pageInfo.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  return items;
}

function isGpuCard(title) {
  if (!/GeForce\s+RTX\s*50/i.test(title) && !/RTX\s*50\d{2}/i.test(title)) return false;
  if (/\b(Laptop|Notebook|Desktop|Infinite|Trident|Raider|Stealth|Cyborg|Katana|Vector|Titan|Venture|Netzteil|PSU|Power\s+Supply|Refurbished|Versandr)/i.test(title)) {
    return false;
  }
  return true;
}

function cleanMsiTitle(title) {
  return title
    .replace(/^MSI\s+(?:Grafikkarten?|Graphics\s+Card)\s+/i, "")
    .replace(/\s*[-–]\s*(?:Refurbished|Versandr[uü]ckl[aä]ufer).*$/i, "")
    .replace(/\s*\*+.*$/, "")
    .trim();
}

function modelFromTitle(title) {
  const m = title.match(/RTX\s*(50(?:90|80|70\s*Ti|70|60\s*Ti|60|50))/i);
  if (!m) return "";
  return `RTX ${m[1].replace(/\s+/g, " ").toUpperCase().replace("TI", "Ti")}`;
}

function fullImage(url) {
  if (!url) return null;
  return url
    .replace(/\/w\d+\/fwebp\/?$/i, "")
    .replace(/[?&]width=\d+/i, "")
    .replace(/_small|_medium|_compact|_large/i, "");
}

async function mapPool(items, concurrency, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      for (;;) {
        const idx = i++;
        if (idx >= items.length) return;
        out[idx] = await fn(items[idx], idx);
      }
    }),
  );
  return out;
}

async function icecat(brand, code) {
  const u = `https://live.icecat.biz/api/?UserName=openIcecat-live&Language=en&Brand=${encodeURIComponent(brand)}&ProductCode=${encodeURIComponent(code)}`;
  try {
    const res = await fetch(u, { headers: { "User-Agent": UA } });
    if (!res.ok) return null;
    const json = await res.json();
    const g = json?.data?.GeneralInfo;
    const img = json?.data?.Image;
    if (!g) return null;
    const mpn = g.BrandPartCode || g.ProductName || code;
    const imageUrl = img?.HighPic || img?.LowPic || null;
    const name = (g.Title || "").replace(/\s+/g, " ").trim();
    if (!mpn || !imageUrl) return null;
    return { mpn, imageUrl, name, productName: g.ProductName || code };
  } catch {
    return null;
  }
}

async function gigabytePage(mpn) {
  const slug = mpn.replace(/\s+/g, "-");
  const url = `https://www.gigabyte.com/Graphics-Card/${slug}`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html" }, redirect: "follow" });
    if (!res.ok) return null;
    const html = await res.text();
    const img =
      html.match(/https:\/\/static\.gigabyte\.com\/StaticFile\/Image\/Global\/[a-f0-9]+\/ProductRemoveBg\/\d+/i)?.[0] ??
      html.match(/property="og:image"\s+content="([^"]+)"/i)?.[1] ??
      null;
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (!img) return null;
    return { urlEn: res.url || url, imageUrl: img, nameEn: h1 || `GIGABYTE ${mpn}` };
  } catch {
    return null;
  }
}

function nameFromSlug(maker, slug) {
  const s = (slug || "").toUpperCase();
  const model = s.match(/RTX-?(50(?:90|80|70TI|70|60TI|60|50))/i)?.[1]?.replace("TI", " Ti") || "";
  const oc = /(?:^|-)O\d{1,2}G/.test(s);
  const vram = s.match(/O?(\d{1,2})G/)?.[1];
  const bits = [];
  if (/ASTRAL-LC/.test(s)) bits.push("ROG Astral LC");
  else if (/ASTRAL/.test(s)) bits.push("ROG Astral");
  else if (/STRIX/.test(s)) bits.push("ROG Strix");
  else if (/MATRIX/.test(s)) bits.push("ROG Matrix");
  else if (/TUF/.test(s)) bits.push("TUF Gaming");
  else if (/PROART/.test(s)) bits.push("ProArt");
  else if (/PRIME/.test(s)) bits.push("PRIME");
  else if (/DUAL/.test(s)) bits.push("Dual");
  if (model) bits.push(`GeForce RTX ${model}`);
  if (vram) bits.push(`${vram}GB`);
  if (oc) bits.push("OC");
  if (/\bBTF\b/.test(s)) bits.push("BTF");
  if (/\bWHITE\b/.test(s)) bits.push("White");
  if (/\bEVO\b/.test(s)) bits.push("EVO");
  if (/\bEDITION-20\b/.test(s)) bits.push("Edition 20");
  return `${maker} ${bits.join(" ")}`.replace(/\s+/g, " ").trim();
}

function cleanOfficialName(maker, name, slug) {
  let n = (name || "").replace(/™/g, "").replace(/\s+/g, " ").trim();
  n = n.replace(/\s+-\s+\d+\s*GB\b[\s\S]*$/i, "");
  n = n.replace(/\s+NVIDIA GeForce.+$/i, "");
  n = n.replace(/\s+Graphics Card$/i, "");
  n = n.replace(/ASUS Dual\s+-/i, "ASUS Dual ");
  n = n.replace(/ASUS TUF Gaming\s+TUF-/i, "ASUS TUF ");
  n = n.replace(/\s+-\s+-+/g, " ");
  n = n.replace(/^(ASUS|GIGABYTE|MSI)\s+\1\s+/i, "$1 ");
  if (!n || n === slug || /^[A-Z0-9]+(?:-[A-Z0-9]+)+$/.test(n) || !/geforce/i.test(n)) {
    n = nameFromSlug(maker, slug);
  }
  if (n && !n.toUpperCase().startsWith(maker.toUpperCase())) n = `${maker} ${n}`;
  return n.replace(/\s+/g, " ").trim();
}

function complete(row) {
  return Boolean(row.mpn && row.imageUrl && row.nameEn);
}

const rows = [];
const seenMpn = new Set();
const seenName = new Set();

function add(row) {
  if (!complete(row)) return false;
  const nk = row.mpn.replace(/[\s_\-]/g, "").toUpperCase();
  const nameKey = `${row.maker}|${row.nameEn}`.toUpperCase();
  if (seenMpn.has(nk) || seenName.has(nameKey)) return false;
  seenMpn.add(nk);
  seenName.add(nameKey);
  rows.push(row);
  return true;
}

// --- MSI official store ---
const msi = await shopifyProducts("de-store.msi.com", "GeForce RTX 50");
for (const p of msi) {
  if (!isGpuCard(p.title)) continue;
  const sku = p.sku && /^912-V\d{3}-\d{3}$/i.test(p.sku) ? p.sku : null;
  const image = fullImage(p.image);
  if (!sku || !image) continue;
  add({
    maker: "MSI",
    nameEn: `MSI ${cleanMsiTitle(p.title)}`.replace(/\s+/g, " "),
    nameZh: null,
    model: modelFromTitle(p.title),
    mpn: sku,
    urlEn: p.url || `https://www.msi.com/Graphics-Cards/${p.handle}`,
    urlZh: `https://cn.msi.com/Graphics-Cards/${p.handle}`,
    imageUrl: image,
    source: "msi-store",
    locale: "en",
  });
}

const asusScraped = existsSync(ASUS_SCRAPE) ? JSON.parse(readFileSync(ASUS_SCRAPE, "utf8")) : [];

// --- ASUS Icecat probe of official model slugs (fills names + 90YV MPNs) ---
const ASUS_MODELS = [
  ["RTX5090", ["32G", "O32G"]],
  ["RTX5080", ["16G", "O16G"]],
  ["RTX5070TI", ["16G", "O16G"]],
  ["RTX5070", ["12G", "O12G"]],
  ["RTX5060TI", ["8G", "O8G", "16G", "O16G"]],
  ["RTX5060", ["8G", "O8G"]],
  ["RTX5050", ["8G", "O8G"]],
];
const ASUS_LINES = [
  ["ROG-ASTRAL", ["GAMING", "WHITE", "BTF-GAMING"]],
  ["ROG-ASTRAL-LC", ["GAMING"]],
  ["ROG-STRIX", ["GAMING", "WHITE-GAMING"]],
  ["ROG-MATRIX", ["GAMING"]],
  ["TUF", ["GAMING", "WHITE-GAMING", "BTF-GAMING", "BTF-WHITE"]],
  ["PROART", [""]],
  ["PRIME", ["", "EVO", "WHITE"]],
  ["DUAL", ["", "EVO", "WHITE", "A"]],
];
const asusSlugs = new Set(asusScraped.map((p) => p.modelSlug).filter(Boolean));
for (const [line, suffixes] of ASUS_LINES) {
  for (const [model, mems] of ASUS_MODELS) {
    for (const mem of mems) {
      for (const suf of suffixes) {
        asusSlugs.add([line, model, mem, suf].filter(Boolean).join("-"));
      }
    }
  }
}
const asusSlugList = [...asusSlugs].filter((s) => /RTX50/i.test(s));
const asusIce = await mapPool(asusSlugList, 12, (slug) => icecat("ASUS", slug));
for (let i = 0; i < asusSlugList.length; i++) {
  const slug = asusSlugList[i];
  const ice = asusIce[i];
  const scraped = asusScraped.find((p) => (p.modelSlug || "").toUpperCase() === slug);
  const mpn = ice?.mpn || (scraped?.imageUrl ? slug : null);
  const image = fullImage(scraped?.imageUrl || ice?.imageUrl);
  const nameEn = cleanOfficialName( "ASUS", scraped?.nameEn || ice?.name || slug, slug);
  if (!mpn || !image) continue;
  const path = slug.toLowerCase();
  const series = slug.startsWith("ROG-") ? "rog-republic-of-gamers"
    : slug.startsWith("TUF") ? "tuf-gaming"
    : slug.startsWith("PROART") ? "proart"
    : slug.startsWith("PRIME") ? "prime"
    : "dual";
  add({
    maker: "ASUS",
    nameEn,
    nameZh: null,
    model: modelFromTitle(nameEn + " " + slug),
    mpn,
    urlEn: scraped?.urlEn || `https://www.asus.com/motherboards-components/graphics-cards/${series}/${path}/`,
    urlZh: scraped?.urlZh || `https://www.asus.com.cn/motherboards-components/graphics-cards/${series}/${path}/`,
    imageUrl: image,
    source: ice ? "asus+icecat" : "asus.com",
    locale: "en",
  });
}

// --- Gigabyte: scrape + Icecat probe of official GV-N codes ---
const gigaScraped = existsSync(GIGA_SCRAPE) ? JSON.parse(readFileSync(GIGA_SCRAPE, "utf8")) : [];

const GIGA_MODELS = [
  ["5090", "32"],
  ["5080", "16"],
  ["507T", "16"],
  ["5070", "12"],
  ["506T", "16"],
  ["506T", "8"],
  ["5060", "8"],
  ["5050", "8"],
];
const GIGA_LINES = [
  "AORUS M",
  "AORUSM ICE",
  "AORUSX W",
  "AORUSX WB",
  "AORUS IF",
  "AORUS STEALTH ICE",
  "GAMING OC",
  "GAMING OCV2",
  "GAMING",
  "WF3OC",
  "WF3OCV2",
  "WF3",
  "WF2OC",
  "WF2MAX OC",
  "WF2",
  "EAGLE OC",
  "EAGLEOC ICE",
  "EAGLEMAX OC",
  "EAGLE",
  "AERO OC",
  "AERO",
];

const gigaCodes = [];
for (const [code, vram] of GIGA_MODELS) {
  for (const line of GIGA_LINES) {
    gigaCodes.push(`GV-N${code}${line}-${vram}GD`);
  }
}
// Featured / unusual SKUs seen on gigabyte.com
gigaCodes.push(
  "GV-N5060AORUS ARI-8GD",
  "GV-N5090AORUS IF-32GD",
  "GV-N5080AORUS IF-16GD",
  "GV-N5080AORUS IF WOOD-16GD",
  "GV-N5090AORUSX W-32GD",
  "GV-N5080AORUSX W-16GD",
  "GV-N5090AORUSX WB-32GD",
  "GV-N5080AORUSX WB-16GD",
);

const featuredGiga = [
  "GV-N5060AORUS ARI-8GD",
  "GV-N5090AORUS IF-32GD",
  "GV-N5080AORUS IF-16GD",
  "GV-N5080AORUS IF WOOD-16GD",
  "GV-N5090AORUSX W-32GD",
  "GV-N5080AORUSX W-16GD",
  "GV-N5090AORUSX WB-32GD",
  "GV-N5080AORUSX WB-16GD",
  ...gigaScraped.map((p) => p.mpn).filter(Boolean),
];
const gigaIce = await mapPool(gigaCodes, 12, (code) => icecat("GIGABYTE", code));
const gigaNeedPage = [];
for (let i = 0; i < gigaCodes.length; i++) {
  const code = gigaCodes[i];
  const ice = gigaIce[i];
  if (ice?.mpn && ice.imageUrl) {
    const nameEn = cleanOfficialName("GIGABYTE", ice.name, code);
    add({
      maker: "GIGABYTE",
      nameEn,
      nameZh: null,
      model: modelFromTitle(nameEn),
      mpn: ice.mpn,
      urlEn: `https://www.gigabyte.com/Graphics-Card/${ice.mpn.replace(/\s+/g, "-")}`,
      urlZh: `https://www.gigabyte.cn/Graphics-Card/${ice.mpn.replace(/\s+/g, "-")}`,
      imageUrl: fullImage(ice.imageUrl),
      source: "gigabyte+icecat",
      locale: "en",
    });
  } else if (featuredGiga.includes(code)) {
    gigaNeedPage.push(code);
  }
}
const gigaPages = await mapPool(gigaNeedPage, 4, (code) => gigabytePage(code));
for (let i = 0; i < gigaNeedPage.length; i++) {
  const code = gigaNeedPage[i];
  const page = gigaPages[i];
  if (!page?.imageUrl) continue;
  add({
    maker: "GIGABYTE",
    nameEn: (page.nameEn || `GIGABYTE ${code}`).replace(/™/g, "").replace(/\s+/g, " ").trim(),
    nameZh: null,
    model: modelFromTitle(page.nameEn || code),
    mpn: code,
    urlEn: page.urlEn,
    urlZh: `https://www.gigabyte.cn/Graphics-Card/${code.replace(/\s+/g, "-")}`,
    imageUrl: fullImage(page.imageUrl),
    source: "gigabyte.com",
    locale: "en",
  });
}

const payload = {
  fetchedAt: new Date().toISOString(),
  sources: [
    "https://de-store.msi.com (Shopify Storefront API — official MSI cards)",
    "https://www.asus.com/motherboards-components/graphics-cards (official series filters)",
    "https://www.gigabyte.com/Graphics-Card + Icecat BrandPartCode",
    "https://live.icecat.biz (open Icecat manufacturer photos + part numbers)",
  ],
  products: rows.sort(
    (a, b) =>
      a.model.localeCompare(b.model, undefined, { numeric: true }) ||
      a.maker.localeCompare(b.maker) ||
      a.nameEn.localeCompare(b.nameEn),
  ),
};

writeFileSync(OUT, JSON.stringify(payload, null, 2) + "\n");
const missing = rows.filter((r) => !complete(r)).length;
const byMaker = Object.fromEntries(
  [...new Set(rows.map((r) => r.maker))].map((m) => [m, rows.filter((r) => r.maker === m).length]),
);
console.log(`wrote ${rows.length} complete official products → ${OUT}`);
console.log(byMaker);
if (missing) console.warn(`WARNING incomplete rows leaked: ${missing}`);
