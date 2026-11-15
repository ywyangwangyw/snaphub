/**
 * Report retailer CatalogProducts that do not map to an official catalog SKU.
 *   npx tsx scripts/audit-product-map.ts
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import raw from "../sw/web/lib/official-catalog.json";
import { officialNameZh } from "../sw/web/lib/official-names";
import { normMpn } from "../sw/web/lib/catalog";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function env(name: string): string {
  const local = readFileSync(join(ROOT, ".env.local"), "utf8");
  const line = local.split("\n").find((l) => l.startsWith(`${name}=`));
  if (!line) throw new Error(`missing ${name}`);
  return line.slice(name.length + 1).replace(/^['"]|['"]$/g, "").trim();
}

process.env.DATABASE_URL = env("DATABASE_URL");

async function main() {
  const { loadData } = await import("../sw/web/lib/data");
  const data = await loadData();
  const catalog = data.catalog;
  const items = data.manufacturerItems;

  const officialMpns = new Set(
    raw.products.filter((p) => p.mpn).map((p) => normMpn(p.mpn!)),
  );
  const officialNames = new Set(
    raw.products.map((p) => `${p.maker.toUpperCase()}|${p.nameEn.toUpperCase()}`),
  );

  const gpu = catalog.filter((p) => p.type === "gpu");
  const other = catalog.filter((p) => p.type !== "gpu");
  const mapped = gpu.filter((p) => p.official);
  const unmapped = gpu.filter((p) => !p.official);

  const catalogWithRetailers = items.filter((i) => i.linkedProducts.length > 0);
  const catalogOrphan = items.filter((i) => i.official && i.linkedProducts.length === 0);
  const linkedKeys = new Set(items.flatMap((i) => i.linkedProducts.map((l) => l.key)));
  const gpuLinked = gpu.filter((p) => linkedKeys.has(p.key));
  const gpuUnlinked = gpu.filter((p) => !linkedKeys.has(p.key));
  const gpuUnlinkedCards = gpuUnlinked.filter((p) => p.mpns.length > 0 && !looksLikeJunk(p.name));

function looksLikeJunk(name: string): boolean {
  return /pc|desktop|laptop|sponsored|cooler|waterblock|decoration|collectible|bundle/i.test(name);
}

  const byMaker: Record<string, { mapped: number; unmapped: number; samples: string[] }> = {};
  for (const p of gpu) {
    const m = p.maker || "(none)";
    byMaker[m] ??= { mapped: 0, unmapped: 0, samples: [] };
    if (p.official) byMaker[m].mapped++;
    else {
      byMaker[m].unmapped++;
      if (byMaker[m].samples.length < 8) {
        byMaker[m].samples.push(
          `${p.name} | mpns=${p.mpns.join("/") || "—"} | ${p.retailers.join(",")}`,
        );
      }
    }
  }

  const unmappedRows = unmapped.map((p) => ({
    name: p.name,
    maker: p.maker,
    model: p.model,
    mpns: p.mpns,
    retailers: p.retailers,
    items: p.items.length,
    officialNameGuess: officialNameZh({ maker: p.maker, nameEn: p.name }),
    mpnInOfficial: p.mpns.some((m) => officialMpns.has(normMpn(m))),
    nameInOfficial: officialNames.has(`${p.maker.toUpperCase()}|${p.name.toUpperCase()}`),
  }));

  console.log(
    JSON.stringify(
      {
        products: catalog.length,
        gpu: gpu.length,
        otherTypes: other.length,
        types: Object.fromEntries(
          Object.entries(
            catalog.reduce<Record<string, number>>((acc, p) => {
              acc[p.type] = (acc[p.type] ?? 0) + 1;
              return acc;
            }, {}),
          ),
        ),
        desktopLeft: catalog.filter((p) => p.type === "desktop" || /desktop|gaming pc|prebuilt/i.test(p.name)).map((p) => p.name).slice(0, 20),
        otherBreakdown: Object.fromEntries(
          Object.entries(
            other.reduce<Record<string, number>>((acc, p) => {
              acc[p.type] = (acc[p.type] ?? 0) + 1;
              return acc;
            }, {}),
          ),
        ),
        gpuMappedOfficial: mapped.length,
        gpuUnmappedOfficial: unmapped.length,
        gpuLinked: gpuLinked.length,
        gpuUnlinked: gpuUnlinked.length,
        gpuUnlinkedWithMpn: gpuUnlinkedCards.length,
        unlinked: gpuUnlinked.map((p) => ({
          name: p.name,
          maker: p.maker,
          mpns: p.mpns,
          retailers: p.retailers,
          image: Boolean(p.imageUrl),
        })),
        catalogItems: items.length,
        catalogWithRetailers: catalogWithRetailers.length,
        catalogNoRetailer: catalogOrphan.length,
        byMaker,
        unmapped: unmappedRows,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack ?? err.message : err);
  process.exit(1);
});
