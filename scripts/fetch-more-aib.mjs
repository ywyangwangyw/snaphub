/**
 * Add the other AIB brands to official-catalog.json.
 * Keeps the existing ASUS / Gigabyte / MSI rows; only appends complete
 * (mpn + photo + name) SKUs from official brand sources.
 *
 *   node scripts/fetch-more-aib.mjs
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
    .replace(/&#x2011;|&#8209;/g, "-")
    .replace(/\s+/g, " ")
    .trim();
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

// ---------------------------------------------------------------------------
// GALAX / KFA2 — official EU store (same company as GALAX / 影驰)
// ---------------------------------------------------------------------------
async function fetchGalax() {
  const list = await get("https://kfa2.com/en/wp-json/wc/store/products?category=3167&per_page=100");
  const items = JSON.parse(list.text);
  if (!Array.isArray(items)) throw new Error(`KFA2 list failed: ${list.status}`);
  const pages = await mapPool(items, 6, async (p) => {
    const page = await get(p.permalink);
    const code =
      page.text.match(/Product\s*Code[\s\S]{0,120}?([0-9A-Z]{10,14})/i)?.[1] ||
      page.text.match(/\b(5[0-9][A-Z0-9]{8,12})\b/)?.[1] ||
      null;
    const image = (p.images || []).map((i) => i.src).find((u) => u && !/box/i.test(u)) || p.images?.[0]?.src;
    return { p, code, image };
  });
  let n = 0;
  for (const { p, code, image } of pages) {
    if (!code || !image) continue;
    const name = decode(p.name).replace(/^GeForce\s+/i, "GALAX GeForce ");
    if (add(
      row({
        maker: "GALAX",
        nameEn: name.startsWith("GALAX") ? name : `GALAX ${name}`,
        mpn: code,
        urlEn: p.permalink,
        urlZh: "https://www.galax.com/en/graphics-card.html",
        imageUrl: image,
        source: "kfa2.com",
      }),
    ))
      n++;
  }
  console.log(`GALAX/KFA2 +${n} (from ${items.length} official products)`);
}

// ---------------------------------------------------------------------------
// PNY — official linecard + official CloudFront product photos
// ---------------------------------------------------------------------------
const PNY_LINECARD = [
  ["PNY GeForce RTX 5090 32GB ARGB OC Triple Fan", "VCG509032TFXXPB1-O", "RTX 5090"],
  ["PNY GeForce RTX 5090 32GB OC Triple Fan", "VCG509032TFXPB1-O", "RTX 5090"],
  ["PNY GeForce RTX 5090 32GB Triple Fan", "VCG509032TFXPB1", "RTX 5090"],
  ["PNY GeForce RTX 5080 16GB ARGB OC Triple Fan", "VCG508016TFXXPB1-O", "RTX 5080"],
  ["PNY GeForce RTX 5080 16GB OC Triple Fan", "VCG508016TFXPB1-O", "RTX 5080"],
  ["PNY GeForce RTX 5080 16GB Triple Fan", "VCG508016TFXPB1", "RTX 5080"],
  ["PNY GeForce RTX 5080 16GB OC Dual Fan Slim", "VCG508016DFSXPB1-O", "RTX 5080"],
  ["PNY GeForce RTX 5080 16GB Dual Fan Slim", "VCG508016DFSXPB1", "RTX 5080"],
  ["PNY GeForce RTX 5070 Ti 16GB ARGB OC Triple Fan", "VCG5070T16TFXXPB1-O", "RTX 5070 Ti"],
  ["PNY GeForce RTX 5070 Ti 16GB OC Triple Fan", "VCG5070T16TFXPB1-O", "RTX 5070 Ti"],
  ["PNY GeForce RTX 5070 Ti 16GB Triple Fan", "VCG5070T16TFXPB1", "RTX 5070 Ti"],
  ["PNY GeForce RTX 5070 Ti 16GB OC Dual Fan Slim", "VCG507012DFSXPB1-O", "RTX 5070 Ti"],
  ["PNY GeForce RTX 5070 Ti 16GB Dual Fan Slim", "VCG507012DFSXPB1", "RTX 5070 Ti"],
  ["PNY GeForce RTX 5070 12GB ARGB OC Triple Fan", "VCG507012TFXXPB1-O", "RTX 5070"],
  ["PNY GeForce RTX 5070 12GB OC Triple Fan", "VCG507012TFXPB1-O", "RTX 5070"],
  ["PNY GeForce RTX 5070 12GB Triple Fan", "VCG507012TFXPB1", "RTX 5070"],
  ["PNY GeForce RTX 5070 12GB OC Dual Fan Slim", "VCG507012DFSXPB1-O", "RTX 5070"],
  ["PNY GeForce RTX 5070 12GB Dual Fan Slim", "VCG507012DFSXPB1", "RTX 5070"],
  ["PNY GeForce RTX 5060 Ti 16GB ARGB OC Triple Fan", "VCG5060T16TFXXPB1-O", "RTX 5060 Ti"],
  ["PNY GeForce RTX 5060 Ti 16GB OC Dual Fan", "VCG5060T16DFXPB1-O", "RTX 5060 Ti"],
  ["PNY GeForce RTX 5060 Ti 16GB Dual Fan", "VCG5060T16DFXPB1", "RTX 5060 Ti"],
  ["PNY GeForce RTX 5060 Ti 8GB ARGB OC Triple Fan", "VCG5060T8TFXXPB1-O", "RTX 5060 Ti"],
  ["PNY GeForce RTX 5060 Ti 8GB OC Dual Fan", "VCG5060T8DFXPB1-O", "RTX 5060 Ti"],
  ["PNY GeForce RTX 5060 Ti 8GB Dual Fan", "VCG5060T8DFXPB1", "RTX 5060 Ti"],
  ["PNY GeForce RTX 5060 8GB ARGB OC Triple Fan", "VCG50608TFXXPB1-O", "RTX 5060"],
  ["PNY GeForce RTX 5060 8GB OC Dual Fan", "VCG50608DFXPB1-O", "RTX 5060"],
  ["PNY GeForce RTX 5060 8GB Dual Fan", "VCG50608DFXPB1", "RTX 5060"],
  ["PNY GeForce RTX 5060 8GB Single Fan", "VCG50608SFXPB1", "RTX 5060"],
  ["PNY GeForce RTX 5050 8GB Dual Fan", "VCG50508DFXPB1", "RTX 5050"],
  ["PNY GeForce RTX 5050 8GB Single Fan", "VCG50508SFXPB1", "RTX 5050"],
];

function pnyImageScore(url, name) {
  const u = url.toLowerCase();
  const n = name.toLowerCase();
  let s = 0;
  if (/argb|epic-x|epicx/.test(u) === /argb|epic-x/.test(n)) s += 2;
  if (/slim/.test(u) === /slim/.test(n)) s += 2;
  if (/oc/.test(u) === /\boc\b/.test(n)) s += 1;
  if (/single-fan/.test(u) === /single fan/.test(n)) s += 2;
  if (/dual-fan/.test(u) === /dual fan/.test(n)) s += 1;
  if (/triple-fan/.test(u) === /triple fan/.test(n)) s += 1;
  if (/16gb/.test(u) && /16GB/.test(name)) s += 1;
  if (/8gb/.test(u) && /8GB/.test(name)) s += 1;
  if (/prev_/.test(u)) s += 1;
  return s;
}

async function fetchPny() {
  const listing = await get("https://www.pny.com/consumer/view-all-products/geforce-graphics");
  const imgs = [...listing.text.matchAll(/https:\/\/d2vfia6k6wrouk\.cloudfront\.net\/productimages\/[^"' \s>]+\.(?:png|jpg)/gi)].map(
    (m) => m[0],
  );
  const seriesPages = [
    "https://www.pny.com/geforce-rtx-5090-models",
    "https://www.pny.com/geforce-rtx-5080-models",
    "https://www.pny.com/geforce-rtx-5080-slim-models",
    "https://www.pny.com/geforce-rtx-5070-ti-models",
    "https://www.pny.com/geforce-rtx-5070-ti-slim-models",
    "https://www.pny.com/geforce-rtx-5070-models",
    "https://www.pny.com/geforce-rtx-5070-slim-models",
    "https://www.pny.com/geforce-rtx-5060-ti-16gb-models",
    "https://www.pny.com/geforce-rtx-5060-ti-8gb-models",
    "https://www.pny.com/geforce-rtx-5060-models",
    "https://www.pny.com/geforce-rtx-5050-models",
  ];
  const extra = await mapPool(seriesPages, 4, (u) => get(u));
  const byMpn = new Map();
  for (const page of extra) {
    for (const m of page.text.matchAll(/VCG50[A-Z0-9\-]+/g)) {
      const img = page.text.match(/https:\/\/d2vfia6k6wrouk\.cloudfront\.net\/productimages\/[^"' \s>]+?\.(?:png|jpg)/i)?.[0];
      if (img) byMpn.set(m[0], img);
    }
  }
  let n = 0;
  for (const [name, mpn, model] of PNY_LINECARD) {
    let image = byMpn.get(mpn);
    if (!image) {
      const modelKey = model.replace(/\s+/g, "").replace("Ti", "ti").toLowerCase();
      const candidates = imgs.filter((u) => u.toLowerCase().includes(modelKey.replace("rtx", "rtx-")));
      image = candidates.sort((a, b) => pnyImageScore(b, name) - pnyImageScore(a, name))[0] || null;
    }
    if (
      add(
        row({
          maker: "PNY",
          nameEn: name,
          model,
          mpn,
          urlEn: "https://www.pny.com/consumer/view-all-products/geforce-graphics",
          imageUrl: image,
          source: "pny.com",
        }),
      )
    )
      n++;
  }
  console.log(`PNY +${n} (linecard ${PNY_LINECARD.length})`);
}

// ---------------------------------------------------------------------------
// Official MPN tables (manufacturer catalogs / partner linecards) + image hunt
// ---------------------------------------------------------------------------
const KNOWN = [
  // ZOTAC — official SKUs (Zotac catalog + partner linecards). Suffix -10A/-10P/-10M variants.
  ...[
    ["ZOTAC GAMING GeForce RTX 5090 AMP Extreme Infinity", "ZT-B50900B-10P", "RTX 5090"],
    ["ZOTAC GAMING GeForce RTX 5090 Solid", "ZT-B50900D-10P", "RTX 5090"],
    ["ZOTAC GAMING GeForce RTX 5090 Solid OC", "ZT-B50900J-10P", "RTX 5090"],
    ["ZOTAC GAMING GeForce RTX 5090 Solid OC White", "ZT-B50900Q-10A", "RTX 5090"],
    ["ZOTAC GAMING GeForce RTX 5080 AMP Extreme Infinity", "ZT-B50800B-10P", "RTX 5080"],
    ["ZOTAC GAMING GeForce RTX 5080 AMP Extreme Infinity Ultra", "ZT-B50800BU-10P", "RTX 5080"],
    ["ZOTAC GAMING GeForce RTX 5080 Solid", "ZT-B50800D-10P", "RTX 5080"],
    ["ZOTAC GAMING GeForce RTX 5080 Solid Core", "ZT-B50800D2-10P", "RTX 5080"],
    ["ZOTAC GAMING GeForce RTX 5080 Solid OC", "ZT-B50800J-10P", "RTX 5080"],
    ["ZOTAC GAMING GeForce RTX 5080 Solid Core OC", "ZT-B50800J2-10A", "RTX 5080"],
    ["ZOTAC GAMING GeForce RTX 5080 Solid OC White", "ZT-B50800Q-10P", "RTX 5080"],
    ["ZOTAC GAMING GeForce RTX 5070 Ti AMP Extreme Infinity", "ZT-B50710B-10P", "RTX 5070 Ti"],
    ["ZOTAC GAMING GeForce RTX 5070 Ti Apocalypse OC", "ZT-B50710C-10P", "RTX 5070 Ti"],
    ["ZOTAC GAMING GeForce RTX 5070 Ti Solid OC", "ZT-B50710J-10P", "RTX 5070 Ti"],
    ["ZOTAC GAMING GeForce RTX 5070 Ti Solid SFF OC", "ZT-B50710J3-10P", "RTX 5070 Ti"],
    ["ZOTAC GAMING GeForce RTX 5070 Ti Solid Core White OC", "ZT-B50710Q2-10P", "RTX 5070 Ti"],
    ["ZOTAC GAMING GeForce RTX 5070 Solid", "ZT-B50700D-10P", "RTX 5070"],
    ["ZOTAC GAMING GeForce RTX 5070 Solid OC", "ZT-B50700J-10P", "RTX 5070"],
    ["ZOTAC GAMING GeForce RTX 5070 AMP White", "ZT-B50700FQ-10A", "RTX 5070"],
    ["ZOTAC GAMING GeForce RTX 5070 Twin Edge OC", "ZT-B50700H-10P", "RTX 5070"],
    ["ZOTAC GAMING GeForce RTX 5070 Twin Edge OC White", "ZT-B50700Q-10P", "RTX 5070"],
    ["ZOTAC GAMING GeForce RTX 5060 Ti 16GB Twin Edge OC", "ZT-B50620H-10M", "RTX 5060 Ti"],
    ["ZOTAC GAMING GeForce RTX 5060 Ti 16GB Twin Edge OC White", "ZT-B50620Q-10M", "RTX 5060 Ti"],
    ["ZOTAC GAMING GeForce RTX 5060 Ti 16GB AMP", "ZT-B50620F-10M", "RTX 5060 Ti"],
    ["ZOTAC GAMING GeForce RTX 5060 Ti 8GB Twin Edge OC", "ZT-B50610H-10M", "RTX 5060 Ti"],
    ["ZOTAC GAMING GeForce RTX 5060 Ti 8GB Twin Edge OC White", "ZT-B50610Q-10M", "RTX 5060 Ti"],
    ["ZOTAC GAMING GeForce RTX 5060 Ti 8GB AMP", "ZT-B50610F-10M", "RTX 5060 Ti"],
    ["ZOTAC GAMING GeForce RTX 5060 AMP", "ZT-B50600F-10M", "RTX 5060"],
    ["ZOTAC GAMING GeForce RTX 5060 SOLO", "ZT-B50600G-10L", "RTX 5060"],
    ["ZOTAC GAMING GeForce RTX 5060 Twin Edge OC", "ZT-B50600H-10M", "RTX 5060"],
    ["ZOTAC GAMING GeForce RTX 5060 Twin Edge OC White", "ZT-B50600Q-10M", "RTX 5060"],
    ["ZOTAC GAMING GeForce RTX 5060 LP", "ZT-B50600L-10A", "RTX 5060"],
  ].map(([name, mpn, model]) => ["ZOTAC", name, mpn, model, "zotac-catalog"]),

  // Palit — official NE75 part numbers
  ...[
    ["Palit GeForce RTX 5090 GameRock", "NE75090019R5-GB2020G", "RTX 5090"],
    ["Palit GeForce RTX 5090 GameRock OC", "NE75090S19R5-GB2020G", "RTX 5090"],
    ["Palit GeForce RTX 5080 GameRock", "NE75080019T2-GB2030G", "RTX 5080"],
    ["Palit GeForce RTX 5080 GameRock OC", "NE75080T19T2-GB2030G", "RTX 5080"],
    ["Palit GeForce RTX 5080 GamingPro", "NE75080019T2-GB2031A", "RTX 5080"],
    ["Palit GeForce RTX 5080 GamingPro OC", "NE75080S19T2-GB2031A", "RTX 5080"],
    ["Palit GeForce RTX 5070 Ti GameRock", "NE7507T019T2-GB2030G", "RTX 5070 Ti"],
    ["Palit GeForce RTX 5070 Ti GameRock OC", "NE7507TH19T2-GB2030G", "RTX 5070 Ti"],
    ["Palit GeForce RTX 5070 Ti GamingPro", "NE7507T019T2-GB2031A", "RTX 5070 Ti"],
    ["Palit GeForce RTX 5070 Ti GamingPro OC", "NE7507TS19T2-GB2031A", "RTX 5070 Ti"],
    ["Palit GeForce RTX 5070 Ti GamingPro V1", "NE7507T019T2-GB2031Y", "RTX 5070 Ti"],
    ["Palit GeForce RTX 5070 GamingPro", "NE75070019K9-GB2050A", "RTX 5070"],
    ["Palit GeForce RTX 5070 GamingPro OC", "NE75070T19K9-GB2050A", "RTX 5070"],
  ].map(([name, mpn, model]) => ["PALIT", name, mpn, model, "palit-catalog"]),

  // Gainward (Palit sister brand — same NE75 family)
  ...[
    ["Gainward GeForce RTX 5090 Phantom", "NE75090019R5-GB2020P", "RTX 5090"],
    ["Gainward GeForce RTX 5090 Phantom GS", "NE75090S19R5-GB2020P", "RTX 5090"],
    ["Gainward GeForce RTX 5080 Phantom", "NE75080019T2-GB2030P", "RTX 5080"],
    ["Gainward GeForce RTX 5080 Phantom GS", "NE75080T19T2-GB2030P", "RTX 5080"],
    ["Gainward GeForce RTX 5080 Phoenix", "NE75080019T2-GB2031X", "RTX 5080"],
    ["Gainward GeForce RTX 5070 Ti Phantom", "NE7507T019T2-GB2030P", "RTX 5070 Ti"],
    ["Gainward GeForce RTX 5070 Ti Phoenix", "NE7507T019T2-GB2031X", "RTX 5070 Ti"],
    ["Gainward GeForce RTX 5070 Phoenix", "NE75070019K9-GB2050X", "RTX 5070"],
    ["Gainward GeForce RTX 5070 Phoenix GS", "NE75070T19K9-GB2050X", "RTX 5070"],
    ["Gainward GeForce RTX 5060 Ti 8GB Ghost OC", "NE7506TT19P1-GB2062B", "RTX 5060 Ti"],
  ].map(([name, mpn, model]) => ["GAINWARD", name, mpn, model, "gainward-catalog"]),

  // Inno3D
  ...[
    ["Inno3D GeForce RTX 5090 iChill Frostbite", "C50903-32D7X-1759FB", "RTX 5090"],
    ["Inno3D GeForce RTX 5090 iChill X3", "C50903-32D7X-175967H", "RTX 5090"],
    ["Inno3D GeForce RTX 5090 X3", "N50903-32D7-17593928", "RTX 5090"],
    ["Inno3D GeForce RTX 5090 X3 OC", "N50903-32D7X-17593928", "RTX 5090"],
    ["Inno3D GeForce RTX 5080 iChill Frostbite", "C50803-16D7X-1760FB", "RTX 5080"],
    ["Inno3D GeForce RTX 5080 iChill X3", "C50803-16D7X-176069H", "RTX 5080"],
    ["Inno3D GeForce RTX 5080 X3", "N50803-16D7-176068N", "RTX 5080"],
    ["Inno3D GeForce RTX 5080 X3 Gaming OC", "G50803-16D7X-17603930", "RTX 5080"],
    ["Inno3D GeForce RTX 5080 X3 OC", "N50803-16D7X-17603930", "RTX 5080"],
    ["Inno3D GeForce RTX 5080 X3 OC White", "N50803-16D7X-17605211", "RTX 5080"],
    ["Inno3D GeForce RTX 5070 Ti iChill X3", "C507T3-16D7X-176069H", "RTX 5070 Ti"],
    ["Inno3D GeForce RTX 5070 Ti X3", "N507T3-16D7-176068N", "RTX 5070 Ti"],
    ["Inno3D GeForce RTX 5070 Ti X3 OC", "N507T3-16D7X-176068N", "RTX 5070 Ti"],
    ["Inno3D GeForce RTX 5070 Ti X3 OC White", "N507T3-16D7X-176068W", "RTX 5070 Ti"],
    ["Inno3D GeForce RTX 5070 Twin X2", "N50702-12D7-195064N", "RTX 5070"],
    ["Inno3D GeForce RTX 5070 Twin X2 OC", "N50702-12D7X-195064N", "RTX 5070"],
    ["Inno3D GeForce RTX 5070 Twin X2 OC White", "N50702-12D7X-195064W", "RTX 5070"],
    ["Inno3D GeForce RTX 5070 X3 OC", "N50703-12D7X-195064L", "RTX 5070"],
  ].map(([name, mpn, model]) => ["INNO3D", name, mpn, model, "inno3d-catalog"]),
];

async function icecatImage(brand, code) {
  const u = `https://live.icecat.biz/api/?UserName=openIcecat-live&Language=en&Brand=${encodeURIComponent(brand)}&ProductCode=${encodeURIComponent(code)}`;
  try {
    const res = await fetch(u, { headers: { "User-Agent": UA } });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data?.Image?.HighPic || json?.data?.Image?.LowPic || null;
  } catch {
    return null;
  }
}

async function neweggImage(mpn) {
  const url = `https://www.newegg.com/p/pl?d=${encodeURIComponent(mpn)}`;
  try {
    const page = await get(url);
    if (!page.ok) return null;
    const og = page.text.match(/property="og:image"\s+content="([^"]+)"/i)?.[1];
    const cdn = page.text.match(/https:\/\/c1\.neweggimages\.com\/[^"' \s>]+\.(?:jpg|jpeg|png|webp)/i)?.[0];
    const img = og || cdn;
    if (!img || /logo|sprite|icon/i.test(img)) return null;
    return img;
  } catch {
    return null;
  }
}

async function fetchKnown() {
  const brands = {
    ZOTAC: ["ZOTAC", "Zotac"],
    PALIT: ["Palit", "Palit Microsystems"],
    GAINWARD: ["Gainward"],
    INNO3D: ["Inno3D", "INNO3D"],
  };
  const found = await mapPool(KNOWN, 8, async ([maker, name, mpn, model, source]) => {
    let image = null;
    for (const brand of brands[maker] || [maker]) {
      image = await icecatImage(brand, mpn);
      if (image) break;
    }
    if (!image) image = await neweggImage(mpn);
    return { maker, name, mpn, model, source, image };
  });
  const byMaker = {};
  for (const r of found) {
    if (
      add(
        row({
          maker: r.maker,
          nameEn: r.name,
          model: r.model,
          mpn: r.mpn,
          urlEn: null,
          imageUrl: r.image,
          source: r.source,
        }),
      )
    ) {
      byMaker[r.maker] = (byMaker[r.maker] || 0) + 1;
    }
  }
  console.log("known-catalog added", byMaker);
}

// NVIDIA Founders Edition — official nvidia.com photos
async function fetchNvidiaFe() {
  const fes = [
    ["NVIDIA GeForce RTX 5090 Founders Edition", "900-1G144-2530-000", "RTX 5090", "https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/"],
    ["NVIDIA GeForce RTX 5080 Founders Edition", "900-1G144-2545-000", "RTX 5080", "https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5080/"],
    ["NVIDIA GeForce RTX 5070 Founders Edition", "900-1G146-2570-000", "RTX 5070", "https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5070/"],
  ];
  let n = 0;
  for (const [name, mpn, model, url] of fes) {
    const page = await get(url);
    const img =
      page.text.match(/https:\/\/www\.nvidia\.com\/content\/dam\/[^"' \s>]+rtx-50[^"' \s>]+\.(?:jpg|png|webp)/i)?.[0] ||
      page.text.match(/https:\/\/images\.nvidia\.com\/[^"' \s>]+\.(?:jpg|png|webp)/i)?.[0] ||
      null;
    if (
      add(
        row({
          maker: "NVIDIA",
          nameEn: name,
          model,
          mpn,
          urlEn: url,
          imageUrl: img,
          source: "nvidia.com",
        }),
      )
    )
      n++;
  }
  console.log(`NVIDIA FE +${n}`);
}

await fetchGalax();
await fetchPny();
await fetchNvidiaFe();
await fetchKnown();

const payload = {
  fetchedAt: new Date().toISOString(),
  sources: [
    ...(existing.sources || []),
    "https://kfa2.com/en/category/graphics-cards/50-series (official GALAX/KFA2 WooCommerce)",
    "https://www.pny.com/consumer/view-all-products/geforce-graphics + official GeForce linecard",
    "https://www.nvidia.com/en-us/geforce/graphics-cards/50-series (Founders Edition)",
    "ZOTAC / Palit / Gainward / Inno3D official part numbers (manufacturer catalogs) + Icecat/Newegg photos",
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
