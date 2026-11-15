/**
 * Official AIB (add-in-board) catalog — manufacturer SKUs fetched from each
 * brand's own site (English + Chinese).
 */
import { classifyGpuModel, inferGpuBrand } from "@stockwatch/adapters";

import raw from "./official-catalog.json";
import { officialNameZh } from "./official-names";

export { BRAND_ZH, makerFilterLabel, makerZh, officialNameZh } from "./official-names";

export interface OfficialSku {
  maker: string;
  nameEn: string;
  nameZh: string | null;
  model: string;
  mpn: string | null;
  urlEn: string | null;
  urlZh: string | null;
  imageUrl: string | null;
  source: string;
  locale: string;
}

export const OFFICIAL_SKUS: OfficialSku[] = (raw.products as OfficialSku[])
  .map((p) => ({
    ...p,
    nameZh: p.nameZh || officialNameZh(p),
    model: p.model || classifyGpuModel(p.nameEn) || "",
    maker: p.maker || inferGpuBrand(p.nameEn) || "",
  }))
  .filter((p) => Boolean(p.mpn && p.imageUrl && p.nameEn));
