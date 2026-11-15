/**
 * Persist official AIB catalog items in Neon so /stock does not rebuild
 * or re-fetch manufacturer SKUs on every request.
 */
import { createHash } from "node:crypto";

import { officialNameZh, OFFICIAL_SKUS } from "./official-catalog";
import { neonQuery } from "./neon-query";
import type { ManufacturerItem } from "./catalog";
import { normMpn } from "./catalog";

type CatalogRow = {
  key: string;
  mpn: string;
  name_en: string;
  name_zh: string | null;
  maker: string;
  model: string;
  type: string;
  image_url: string;
  url_en: string | null;
  url_zh: string | null;
  official: boolean;
};

function toItem(r: CatalogRow): ManufacturerItem {
  return {
    key: r.key,
    mpn: r.mpn,
    nameEn: r.name_en,
    nameZh: r.name_zh,
    maker: r.maker,
    model: r.model,
    type: (r.type as ManufacturerItem["type"]) || "gpu",
    imageUrl: r.image_url,
    urlEn: r.url_en,
    urlZh: r.url_zh,
    official: r.official,
    soldBy: [],
    soldByUrls: {},
    linkedProducts: [],
  };
}

function seedRows(): CatalogRow[] {
  return OFFICIAL_SKUS.filter((s) => s.mpn && s.imageUrl).map((s) => ({
    key: `mpn:${normMpn(s.mpn!)}`,
    mpn: s.mpn!,
    name_en: s.nameEn,
    name_zh: officialNameZh(s),
    maker: s.maker,
    model: s.model,
    type: "gpu",
    image_url: s.imageUrl!,
    url_en: s.urlEn,
    url_zh: s.urlZh,
    official: true,
  }));
}

async function ensureTable(): Promise<void> {
  await neonQuery`
    CREATE TABLE IF NOT EXISTS catalog_items (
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
    )
  `;
}

async function readRows(): Promise<ManufacturerItem[]> {
  const rows = await neonQuery<CatalogRow>`
    SELECT key, mpn, name_en, name_zh, maker, model, type, image_url, url_en, url_zh, official
    FROM catalog_items
    ORDER BY model, maker, name_en
  `;
  return rows.map(toItem);
}

async function upsertRows(rows: CatalogRow[]): Promise<void> {
  for (const r of rows) {
    await neonQuery`
      INSERT INTO catalog_items (key, mpn, name_en, name_zh, maker, model, type, image_url, url_en, url_zh, official, updated_at)
      VALUES (
        ${r.key}, ${r.mpn}, ${r.name_en}, ${r.name_zh}, ${r.maker}, ${r.model}, ${r.type},
        ${r.image_url}, ${r.url_en}, ${r.url_zh}, ${r.official}, now()
      )
      ON CONFLICT (key) DO UPDATE SET
        mpn = EXCLUDED.mpn,
        name_en = EXCLUDED.name_en,
        name_zh = EXCLUDED.name_zh,
        maker = EXCLUDED.maker,
        model = EXCLUDED.model,
        type = EXCLUDED.type,
        image_url = EXCLUDED.image_url,
        url_en = EXCLUDED.url_en,
        url_zh = EXCLUDED.url_zh,
        official = EXCLUDED.official,
        updated_at = now()
    `;
  }
}

let _ready: Promise<ManufacturerItem[]> | null = null;

/** Load persisted catalog items. Seeds the table from the official JSON once. */
export async function loadPersistedCatalogItems(): Promise<ManufacturerItem[]> {
  if (_ready) return _ready;
  _ready = (async () => {
    try {
      await ensureTable();
      const existing = await readRows();
      const seed = seedRows();
      const leftoverZh = /TUF|GeForce|Gaming|Dual|EVO|PRIME|ProArt|WINDFORCE|EAGLE|VENTUS/i;
      const official = existing.filter((r) => r.official);
      const needsRefresh =
        official.length !== seed.length ||
        official.some((r) => !r.nameZh || leftoverZh.test(r.nameZh));
      if (needsRefresh) {
        await upsertRows(seed);
        const keys = seed.map((r) => r.key);
        if (keys.length > 0) {
          // Keep unofficial rows the poller added for retailer-only SKUs.
          await neonQuery`DELETE FROM catalog_items WHERE official = true AND NOT (key = ANY(${keys}))`;
        }
        return readRows();
      }
      return existing;
    } catch (err) {
      console.warn("[catalog-store] falling back to bundled official SKUs:", err instanceof Error ? err.message : err);
      _ready = null;
      return seedRows().map(toItem);
    }
  })();
  return _ready;
}

function compactMpn(mpn: string): string {
  return mpn.toUpperCase().replace(/[\s_\-]+/g, "");
}

/** Keys a retailer MPN might use for the same catalog row: compact form,
 *  normMpn (PNY CR…→VCG…), ASUS URL slug, MSI model name, Zotac 10A/10M stem. */
function aliasKeys(mpn: string, maker?: string | null, nameEn?: string | null, urlEn?: string | null): string[] {
  const keys = new Set<string>();
  const add = (s?: string | null) => {
    if (!s) return;
    const raw = compactMpn(s);
    const norm = compactMpn(normMpn(s));
    if (raw) keys.add(raw);
    if (norm) keys.add(norm);
    if (norm) keys.add(norm.replace(/(\d)[A-Z]$/, "$1"));
  };
  add(mpn);
  if ((maker ?? "").toUpperCase() === "ASUS" && urlEn) {
    const slug = urlEn.replace(/\/+$/, "").split("/").pop() ?? "";
    if (/rtx50/i.test(slug)) add(slug);
  }
  if ((maker ?? "").toUpperCase() === "MSI" && nameEn) {
    add(nameEn.replace(/^MSI\s+/i, "").replace(/\bGeForce\s+/i, "").trim());
  }
  return [...keys];
}

/** MPN → catalog image URL (official first), indexed under every alias. */
export function catalogImageMap(items: ManufacturerItem[]): Map<string, string> {
  const map = new Map<string, string>();
  const put = (key: string, url: string, official: boolean) => {
    if (!key) return;
    if (!map.has(key) || official) map.set(key, url);
  };
  for (const it of items) {
    if (!it.mpn || !it.imageUrl) continue;
    for (const k of aliasKeys(it.mpn, it.maker, it.nameEn, it.urlEn)) {
      put(k, it.imageUrl, it.official);
    }
  }
  for (const sku of OFFICIAL_SKUS) {
    if (!sku.mpn || !sku.imageUrl) continue;
    for (const k of aliasKeys(sku.mpn, sku.maker, sku.nameEn, sku.urlEn)) {
      put(k, sku.imageUrl, true);
    }
  }
  return map;
}

export function lookupCatalogImage(map: Map<string, string>, mpn: string | null | undefined): string | undefined {
  if (!mpn) return;
  for (const k of aliasKeys(mpn)) {
    const hit = map.get(k);
    if (hit) return hit;
  }
  // PNY renewed/open-box listings use CR…-O; official is often the same
  // dual-fan SKU without the OC suffix. Only used when every exact alias missed.
  const dropped = mpn.replace(/-O$/i, "");
  if (dropped !== mpn) {
    for (const k of aliasKeys(dropped)) {
      const hit = map.get(k);
      if (hit) return hit;
    }
  }
}

/** Persist retailer-only leftover SKUs (mpn + image) so the next poll and
 *  the Catalog tab keep them. Never overwrites an official row. */
export async function persistRetailerCatalogItems(items: ManufacturerItem[]): Promise<number> {
  const rows = items.filter((it) => it.mpn && it.imageUrl && it.maker && !it.official);
  if (rows.length === 0) return 0;
  try {
    await ensureTable();
    const existing = await neonQuery<{ mpn: string }>`SELECT mpn FROM catalog_items`;
    const have = new Set(existing.map((r) => compactMpn(r.mpn)));
    const fresh = rows.filter((it) => !have.has(compactMpn(it.mpn!)));
    if (fresh.length === 0) return 0;
    await upsertRows(
      fresh.map((it) => ({
        key: `mpn:${normMpn(it.mpn!)}`,
        mpn: it.mpn!,
        name_en: it.nameEn,
        name_zh: it.nameZh || officialNameZh({ maker: it.maker, nameEn: it.nameEn }),
        maker: it.maker,
        model: it.model,
        type: it.type || "gpu",
        image_url: it.imageUrl!,
        url_en: it.urlEn,
        url_zh: it.urlZh,
        official: false,
      })),
    );
    _ready = null;
    return fresh.length;
  } catch (err) {
    console.warn("[catalog-store] leftover upsert failed:", err instanceof Error ? err.message : err);
    return 0;
  }
}

function hashUrl(url: string): string {
  return createHash("sha256").update(url).digest("hex");
}

/** Cache official product photos into listing_images so /api/img is local. */
export async function cacheCatalogImages(items: ManufacturerItem[]): Promise<{ ok: number; skip: number; fail: number }> {
  let ok = 0;
  let skip = 0;
  let fail = 0;
  for (const it of items) {
    if (!it.imageUrl) continue;
    const urlHash = hashUrl(it.imageUrl);
    try {
      const hit = await neonQuery<{ url_hash: string }>`
        SELECT url_hash FROM listing_images WHERE url_hash = ${urlHash} LIMIT 1
      `;
      if (hit.length > 0) {
        skip++;
        continue;
      }
      const res = await fetch(it.imageUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
          Referer: new URL(it.imageUrl).origin + "/",
        },
        redirect: "follow",
      });
      if (!res.ok) {
        fail++;
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length === 0) {
        fail++;
        continue;
      }
      const contentType = res.headers.get("content-type")?.split(";")[0] || "image/jpeg";
      await neonQuery`
        INSERT INTO listing_images (url_hash, url, data, content_type)
        VALUES (${urlHash}, ${it.imageUrl}, decode(${buf.toString("hex")}, 'hex'), ${contentType})
        ON CONFLICT (url_hash) DO NOTHING
      `;
      ok++;
    } catch {
      fail++;
    }
  }
  return { ok, skip, fail };
}
