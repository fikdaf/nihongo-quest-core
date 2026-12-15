/**
 * Furigana parsing for Japanese study text.
 *
 * Two notations are supported:
 * - Explicit: {漢字|かんじ} marks the base text and its reading.
 * - Parenthesized: 漢字（かんじ） or 漢字(かんじ), where the base is the
 *   run of kanji directly before the parenthesis.
 */

export type FuriganaSegment =
  | { type: "text"; value: string }
  | { type: "ruby"; base: string; reading: string };

const EXPLICIT = /\{([^|{}]+)\|([^{}]+)\}/g;
const KANJI_RUN = /([\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF々]+)(?:（([^）]+)）|\(([^)]+)\))/g;

function parseParenthesized(text: string): FuriganaSegment[] {
  const segments: FuriganaSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(KANJI_RUN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, index) });
    }
    segments.push({
      type: "ruby",
      base: match[1] ?? "",
      reading: match[2] ?? match[3] ?? "",
    });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ type: "text", value: text.slice(lastIndex) });
  }
  return segments;
}

/** Parse annotated text into text and ruby segments, in order. */
export function parseFurigana(text: string): FuriganaSegment[] {
  const segments: FuriganaSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(EXPLICIT)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push(...parseParenthesized(text.slice(lastIndex, index)));
    }
    segments.push({
      type: "ruby",
      base: match[1] ?? "",
      reading: match[2] ?? "",
    });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push(...parseParenthesized(text.slice(lastIndex)));
  }
  return segments.filter(
    (segment) => segment.type === "ruby" || segment.value.length > 0,
  );
}

/** The text with readings removed, keeping the base kanji. */
export function stripFurigana(text: string): string {
  return parseFurigana(text)
    .map((segment) => (segment.type === "ruby" ? segment.base : segment.value))
    .join("");
}

/** The reading of the whole text, with ruby bases replaced by readings. */
export function furiganaReading(text: string): string {
  return parseFurigana(text)
    .map((segment) =>
      segment.type === "ruby" ? segment.reading : segment.value,
    )
    .join("");
}
