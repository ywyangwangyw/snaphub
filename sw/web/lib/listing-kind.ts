/** Titles that describe a whole system rather than a card. */
export function looksLikeSystemTitle(title: string): boolean {
  return (
    /\b(?:gaming\s+pc|gaming\s+desktop|desktop(?:\s+pc|\s+computer)?|laptop|notebook|gaming\s+computer|copilot\+\s*pc|mini\s+pc|workstation|prebuilt|all[-\s]?in[-\s]?one)\b/i.test(title)
    || (/\b(?:ryzen|core\s+i[3579]|intel\s+i[3579]|ultra\s+[579])\b/i.test(title) && /\b(?:ssd|nvme|\d\s*tb)\b/i.test(title))
  );
}

/** Prebuilt desktop PCs — hidden from listings and the catalog for now. */
export function isDesktopListing(input: {
  category?: string | null;
  title?: string | null;
  productMpn?: string | null;
  productName?: string | null;
}): boolean {
  if ((input.category ?? "").toLowerCase() === "desktop") return true;
  if (input.productMpn && /\s+Desktop$/i.test(input.productMpn)) return true;
  if (input.title && looksLikeSystemTitle(input.title)) return true;
  if (input.productName && looksLikeSystemTitle(input.productName)) return true;
  return false;
}
