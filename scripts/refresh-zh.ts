/**
 * Rewrite catalog_items.name_zh from officialNameZh.
 *   npx tsx scripts/refresh-zh.ts
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

import raw from "../sw/web/lib/official-catalog.json";
import { officialNameZh } from "../sw/web/lib/official-names";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function env(name: string): string {
  const local = readFileSync(join(ROOT, ".env.local"), "utf8");
  const line = local.split("\n").find((l) => l.startsWith(`${name}=`));
  if (!line) throw new Error(`missing ${name}`);
  return line.slice(name.length + 1).replace(/^['"]|['"]$/g, "").trim();
}

async function main() {
  const sql = neon(env("DATABASE_URL"));
  let updated = 0;
  for (const p of raw.products) {
    const zh = officialNameZh({ maker: p.maker, nameEn: p.nameEn });
    await sql`UPDATE catalog_items SET name_zh = ${zh}, updated_at = now() WHERE name_en = ${p.nameEn}`;
    updated++;
  }
  const leftover = await sql`
    SELECT count(*)::int AS n FROM catalog_items
    WHERE name_zh ~ 'TUF|GeForce|\\mDual\\M|\\mEVO\\M|PRIME|ProArt'
  `;
  const sample = await sql`
    SELECT name_zh FROM catalog_items
    WHERE name_en ILIKE '%TUF Gaming GeForce RTX 5060 Ti%'
    LIMIT 3
  `;
  console.log(JSON.stringify({ updated, leftover: leftover[0]?.n, sample: sample.map((r) => r.name_zh) }));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
