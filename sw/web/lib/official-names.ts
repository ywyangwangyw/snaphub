/** Client-safe EN/ZH labels matching mainland official / JD product names. */

export const BRAND_ZH: Record<string, string> = {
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
  ASROCK: "华擎",
  MAXSUN: "铭瑄",
  YESTON: "盈通",
  MANLI: "万丽",
  NVIDIA: "英伟达",
};

/** Longest-first product-line map used by mainland brand sites and JD. */
const LINE_ZH: [RegExp, string][] = [
  [/\bROG\s+ASTRAL(?:\s+LC)?\b/i, "ROG 夜神"],
  [/\bROG\s+STRIX\b/i, "ROG 猛禽"],
  [/\bROG\s+MATRIX\b/i, "ROG MATRIX"],
  [/\bTUF(?:\s+GAMING)?\b/i, "电竞特工"],
  [/\bPROART\b/i, "创艺国度"],
  [/\bPRIME\b/i, "大师"],
  [/\bDUAL\s+FAN\b/i, "双风扇"],
  [/\bTRIPLE\s+FAN\b/i, "三风扇"],
  [/\bSINGLE\s+FAN\b/i, "单风扇"],
  [/\bDUAL\b/i, "双风扇"],
  [/\bAORUS\s+MASTER\b/i, "超级雕"],
  [/\bAORUS\s+XTREME\b/i, "超级雕"],
  [/\bAORUS\b/i, "大雕"],
  [/\bWATERFORCE\b/i, "水雕"],
  [/\bWINDFORCE\b/i, "风魔"],
  [/\bEAGLE(?:\s+OC)?\s+ICE\b/i, "冰猎鹰"],
  [/\bEAGLE\b/i, "猎鹰"],
  [/\bAERO\b/i, "雪鹰"],
  [/\bGAMING\s+TRIO\b/i, "魔龙"],
  [/\bGAMING\s+X\b/i, "魔龙"],
  [/\bSUPRIM\b/i, "超龙"],
  [/\bVANGUARD\b/i, "无双"],
  [/\bVENTUS\b/i, "万图师"],
  [/\bSHADOW\b/i, "暗影"],
  [/\bINSPIRE\b/i, "启航"],
  [/\bEXPERT\b/i, "专家"],
  [/\bAMP\s+EXTREME\s+INFINITY\b/i, "至尊"],
  [/\bTWIN\s+EDGE\b/i, "双子"],
  [/\bTWIN\s+X2\b/i, "双风扇"],
  [/\bAPOCALYPSE\b/i, "天启"],
  [/\bSOLO\b/i, "单风扇"],
  [/\bAMP\b/i, "AMP"],
  [/\bSOLID(?:\s+CORE)?\b/i, "SOLID"],
  [/\bGAMEROCK\b/i, "游戏摇滚"],
  [/\bGAMINGPRO\b/i, "游戏高手"],
  [/\bPHANTOM\b/i, "幻影"],
  [/\bPHOENIX\b/i, "凤凰"],
  [/\bGHOST\b/i, "幽灵"],
  [/\bICHILL\s+FROSTBITE\b/i, "冰龙 冰霜"],
  [/\bICHILL\b/i, "冰龙"],
  [/\bEX\s+GAMER\b/i, "EX 玩家"],
  [/\b1-CLICK\s+OC\b/i, "一键超频"],
  [/\bHOF\b/i, "名人堂"],
  [/\bEPIC-?X\b/i, "超频"],
  [/\bFOUNDERS\s+EDITION\b/i, "创始版"],
  [/\bVULCAN\s+W\b/i, "火神 白"],
  [/\bVULCAN\b/i, "火神"],
  [/\bNEPTUNE\b/i, "水神"],
  [/\bULTRA\s+W\b/i, "Ultra 白"],
  [/\bULTRA\b/i, "Ultra"],
  [/\bBATTLE\s*-?AX(?:\s+DUO)?\b/i, "战斧"],
  [/\bMINI\s+W\b/i, "迷你 白"],
  [/\bMINI\b/i, "迷你"],
  [/\bMEOW-?ORG(?:\s+DUO)?\b/i, "喵将"],
  [/\bCOLORFIRE\b/i, ""],
  [/\bICRAFT\b/i, "iCraft"],
  [/\bTERMINATOR(?:X3)?\b/i, "终结者"],
  [/\bSAKURA\b/i, "樱花"],
  [/\bGAME\s*ACE\b/i, "GameAce"],
];

export function makerZh(maker: string | null | undefined): string | null {
  if (!maker) return null;
  return BRAND_ZH[maker.toUpperCase()] ?? null;
}

/** Dropdown label: `ASUS 华硕`. Skips the extra token when EN and ZH are the same. */
export function makerFilterLabel(maker: string): string {
  const zh = makerZh(maker);
  if (!zh || zh.toUpperCase() === maker.toUpperCase()) return maker;
  return `${maker} ${zh}`;
}

function modelToken(name: string): string {
  const m = name.match(/RTX\s*™?\s*(50(?:90|80|70\s*Ti|70|60\s*Ti|60|50)(?:\s*D(?:\s*v2)?)?)/i)
    || name.match(/RTX\s*(50(?:90|80|70Ti|70|60Ti|60|50))/i);
  if (!m) return "";
  return `RTX ${m[1].replace(/\s+/g, " ").replace(/TI/gi, "Ti")}`;
}

function vramToken(name: string): string {
  const m =
    name.match(/\b(8|12|16|24|32)\s*GB\b/i) ||
    name.match(/\b(?:OC)?(8|12|16|24|32)G\b/i);
  return m ? `${m[1]}G` : "";
}

function extras(name: string, maker: string): string[] {
  const out: string[] = [];
  if (/\bADVANCED\b/i.test(name)) out.push("进阶");
  if (/\bEVO\b/i.test(name)) out.push("进化版");
  if (/\bBTF\b/i.test(name)) out.push("背插");
  if (/\bSFF\b/i.test(name)) out.push("SFF");
  if (/\bDUO\b/i.test(name) && !/\bDUAL\s+FAN\b/i.test(name)) out.push("双风扇");
  if (/\bX3\b/i.test(name) && !/iChill/i.test(name)) out.push("三风扇");
  if (/\b2X\b/i.test(name)) out.push("双风扇");
  if (/\b3X\b/i.test(name)) out.push("三风扇");
  if (/\bWHITE|雪装|\bW\b/i.test(name) && !/Ultra\s+W|Vulcan\s+W|Mini\s+W|TRW/i.test(name)) {
    if (/\bWHITE\b/i.test(name)) out.push("白色");
  }
  if (/\bICE\b/i.test(name) && !/EAGLE/i.test(name)) out.push("冰");
  if (/\bLP\b/i.test(name)) out.push("低矮版");
  if (/\bCLASSIC\b/i.test(name)) out.push("经典");
  if (/\bAIGA\b/i.test(name)) out.push("瑷珈");
  if (/\bARGB\b/i.test(name)) out.push("幻彩");
  if (/\bSLIM\b/i.test(name)) out.push("超薄");
  if (/\bGS\b/i.test(name) && /GAINWARD/i.test(maker)) out.push("超频版");
  if (/\bOC\b/i.test(name) && !/1-CLICK\s+OC/i.test(name)) out.push("超频版");
  if (/\bV2\b/i.test(name)) out.push("V2");
  return out;
}

function lineToken(name: string, maker: string): string {
  const up = maker.toUpperCase();
  const extra: [RegExp, string][] =
    up === "GIGABYTE" ? [[/\bGAMING\b/i, "魔鹰"]]
    : up === "MSI" ? [[/\bGAMING\b/i, "魔龙"]]
    : up === "COLORFUL" || up === "COLORFIRE" ? [[/\bGAMING\b/i, "游戏"]]
    : [];
  for (const [re, zh] of [...LINE_ZH, ...extra]) {
    if (re.test(name)) return zh;
  }
  return "";
}

/**
 * Mainland retail / official-site style name.
 * 华硕 电竞特工 RTX 5060 Ti 8G 超频版
 * Always built from the English name — do not keep leftover EN tokens.
 */
export function officialNameZh(input: {
  maker: string;
  nameEn: string;
  nameZh?: string | null;
}): string {
  const brand = makerZh(input.maker) ?? input.maker;
  const name = input.nameEn || "";
  const igame = /\biGame\b/i.test(name) ? "iGame" : "";
  const line = lineToken(name, input.maker);
  const model = modelToken(name);
  const vram = vramToken(name);
  const extra = extras(name, input.maker);
  const parts = [brand, igame, line, model, vram, ...extra].filter(Boolean);
  return parts.join(" ").replace(/\s+/g, " ").trim();
}
