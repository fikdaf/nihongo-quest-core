/**
 * Weighted character counting for posts on X, where CJK characters count
 * double. Japanese study accounts hit this constantly: a draft that looks
 * short enough in raw characters can still be over the limit.
 */

const URL_PATTERN = /https?:\/\/\S+/g;
/** X shortens every URL to this many weighted characters. */
export const X_URL_WEIGHT = 23;
export const X_DEFAULT_LIMIT = 280;

function charWeight(codePoint: number): number {
  const isWide =
    (codePoint >= 0x1100 && codePoint <= 0x11ff) || // Hangul Jamo
    (codePoint >= 0x2e80 && codePoint <= 0x9fff) || // CJK radicals, kana, kanji
    (codePoint >= 0xa000 && codePoint <= 0xa4cf) || // Yi
    (codePoint >= 0xac00 && codePoint <= 0xd7a3) || // Hangul syllables
    (codePoint >= 0xf900 && codePoint <= 0xfaff) || // CJK compatibility
    (codePoint >= 0xfe30 && codePoint <= 0xfe6f) || // CJK compatibility forms
    (codePoint >= 0xff00 && codePoint <= 0xff60) || // Fullwidth forms
    (codePoint >= 0xffe0 && codePoint <= 0xffe6) ||
    (codePoint >= 0x20000 && codePoint <= 0x2fffd) ||
    (codePoint >= 0x30000 && codePoint <= 0x3fffd);
  return isWide ? 2 : 1;
}

/**
 * Weighted length of a post the way X counts it: CJK characters weigh 2,
 * everything else weighs 1, and each URL weighs 23 regardless of length.
 */
export function countWeighted(text: string): number {
  let total = 0;
  const withoutUrls = text.replace(URL_PATTERN, () => {
    total += X_URL_WEIGHT;
    return "";
  });
  for (const char of withoutUrls) {
    total += charWeight(char.codePointAt(0) ?? 0);
  }
  return total;
}

/** Weighted characters left before the limit, negative when over. */
export function remainingWeighted(
  text: string,
  limit: number = X_DEFAULT_LIMIT,
): number {
  return limit - countWeighted(text);
}
