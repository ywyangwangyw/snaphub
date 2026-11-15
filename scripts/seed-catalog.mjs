/**
 * Persist official catalog items + photos in Neon.
 *   node scripts/seed-catalog.mjs
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const raw = JSON.parse(readFileSync(join(ROOT, "sw/web/lib/official-catalog.json"), "utf8"));

function env(name) {
  const local = readFileSync(join(ROOT, ".env.local"), "utf8");
  const line = local.split("\n").find((l) => l.startsWith(`${name}=`));
  if (!line) return process.env[name];
  return line.slice(name.length + 1).replace(/^['"]|['"]$/g, "").trim();
}

const BRAND_ZH = {
  ASUS: "华硕",
  MSI: "微星",
  GIGABYTE: "技嘉",
  ZOTAC: "索泰",
  PNY: "PNY",
  PALIT: "帕利特",
  INNO3D: "映众",
  GAINWARD: "耕升",
  COLORFUL: "七彩虹",
  COLORFIRE: "七彩虹",
  GALAX: "影驰",
  KFA2: "影驰",
  MAXSUN: "铭瑄",
  NVIDIA: "英伟达",
};

function nameZhOf(p) {
  if (p.nameZh) return p.nameZh;
  const brand = BRAND_ZH[String(p.maker).toUpperCase()] || p.maker;
  let rest = String(p.nameEn)
    .replace(/^(?:ASUS|MSI|GIGABYTE|ZOTAC|PNY|PALIT|INNO3D|GAINWARD|COLORFUL|COLORFIRE|GALAX|KFA2|MAXSUN|NVIDIA|Colorful)\s+/i, "")
    .replace(/^MS-/i, "")
    .replace(/\bGeForce\s+/i, "")
    .replace(/\bGDDR\d+\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const lines = [
    [/\bROG\s+ASTRAL\b/i, "ROG 夜神"],
    [/\bROG\s+STRIX\b/i, "ROG 猛禽"],
    [/\bTUF(?:\s+GAMING)?\b/i, "电竞特工"],
    [/\bPROART\b/i, "创艺国度"],
    [/\bPRIME\b/i, "大师"],
    [/\bDUAL\b/i, "双风扇"],
    [/\bEVO\b/i, "进化版"],
    [/\bSUPRIM\b/i, "超龙"],
    [/\bVANGUARD\b/i, "无双"],
    [/\bGAMING\s+TRIO\b/i, "魔龙"],
    [/\bVENTUS\b/i, "万图师"],
    [/\bSHADOW\b/i, "暗黑"],
    [/\bINSPIRE\b/i, "启航"],
    [/\bAORUS\b/i, "雕"],
    [/\bWINDFORCE\b/i, "魔鹰"],
    [/\bAMP\s+EXTREME\s+INFINITY\b/i, "至尊"],
    [/\bTWIN\s+EDGE\b/i, "双子"],
    [/\bGAMEROCK\b/i, "游戏摇滚"],
    [/\bGAMINGPRO\b/i, "游戏高手"],
    [/\bPHANTOM\b/i, "幻影"],
    [/\bPHOENIX\b/i, "凤凰"],
    [/\bGHOST\b/i, "幽灵"],
    [/\bICHILL\b/i, "冰龙"],
    [/\b1-CLICK\s+OC\b/i, "一键超频"],
    [/\bHOF\b/i, "名人堂"],
    [/\bFOUNDERS\s+EDITION\b/i, "创始版"],
    [/\bVULCAN\s+W\b/i, "火神 白"],
    [/\bVULCAN\b/i, "火神"],
    [/\bNEPTUNE\b/i, "水神"],
    [/\bULTRA\s+W\b/i, "Ultra 白"],
    [/\bBATTLE\s*-?AX\b/i, "战斧"],
    [/\bMINI\s+W\b/i, "迷你 白"],
    [/\bMINI\b/i, "迷你"],
    [/\bAIGA\b/i, "瑷珈"],
    [/\bTERMINATOR\b/i, "终结者"],
  ];
  for (const [re, zh] of lines) rest = rest.replace(re, zh);
  return `${brand} ${rest}`.replace(/\s+/g, " ").trim();
}

function normMpn(mpn) {
  return String(mpn)
    .toUpperCase()
    .replace(/^CR(\d{3})/, "VCG$1")
    .replace(/[\s_]+/g, "")
    .replace(/-?(\d{1,2})GD?$/, "-$1G");
}

const sql = neon(env("DATABASE_URL"));
const products = (raw.products || []).filter((p) => p.mpn && p.imageUrl);

await sql`CREATE TABLE IF NOT EXISTS catalog_items (
  key text PRIMARY KEY,
  mpn text NOT NULL,
  name_en text NOT NULL,
  name_zh text,
  maker text NOT NULL,
  model text NOT NULL,
  type text NOT NULL DEFAULT 'gpu',
  image_url text NOT NULL,
  url_en text,
  url_zh text,
  official boolean NOT NULL DEFAULT true,
  source text,
  updated_at timestamptz NOT NULL DEFAULT now()
)`;

await sql`TRUNCATE catalog_items`;
let upserted = 0;
for (const p of products) {
  const key = `mpn:${normMpn(p.mpn)}`;
  await sql`
    INSERT INTO catalog_items (key, mpn, name_en, name_zh, maker, model, type, image_url, url_en, url_zh, official, source, updated_at)
    VALUES (${key}, ${p.mpn}, ${p.nameEn}, ${nameZhOf(p)}, ${p.maker}, ${p.model}, ${"gpu"}, ${p.imageUrl}, ${p.urlEn}, ${p.urlZh}, ${true}, ${p.source || "official"}, now())
    ON CONFLICT (key) DO UPDATE SET
      mpn = EXCLUDED.mpn,
      name_en = EXCLUDED.name_en,
      name_zh = EXCLUDED.name_zh,
      maker = EXCLUDED.maker,
      model = EXCLUDED.model,
      image_url = EXCLUDED.image_url,
      url_en = EXCLUDED.url_en,
      url_zh = EXCLUDED.url_zh,
      official = EXCLUDED.official,
      source = EXCLUDED.source,
      updated_at = now()
  `;
  upserted++;
}

let ok = 0;
let skip = 0;
let fail = 0;
for (const p of products) {
  const urlHash = createHash("sha256").update(p.imageUrl).digest("hex");
  const hit = await sql`SELECT url_hash FROM listing_images WHERE url_hash = ${urlHash} LIMIT 1`;
  if (hit.length > 0) {
    skip++;
    continue;
  }
  try {
    const res = await fetch(p.imageUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        Referer: new URL(p.imageUrl).origin + "/",
      },
      redirect: "follow",
    });
    if (!res.ok) {
      fail++;
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length) {
      fail++;
      continue;
    }
    const contentType = (res.headers.get("content-type") || "image/jpeg").split(";")[0];
    await sql`
      INSERT INTO listing_images (url_hash, url, data, content_type)
      VALUES (${urlHash}, ${p.imageUrl}, decode(${buf.toString("hex")}, 'hex'), ${contentType})
      ON CONFLICT (url_hash) DO NOTHING
    `;
    ok++;
  } catch {
    fail++;
  }
}

const count = await sql`SELECT count(*)::int AS n FROM catalog_items`;
console.log(`catalog_items: ${count[0].n} rows (upserted ${upserted})`);
console.log(`listing_images cached: ${ok} new, ${skip} already stored, ${fail} failed`);
