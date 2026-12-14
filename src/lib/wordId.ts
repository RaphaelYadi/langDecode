/**
 * Stable identity for an authored token. A token's identity is its exact
 * Hanzi plus its pinyin, so 你 and 你们 never collapse into the same word.
 */
export function makeWordId(hanzi: string, pinyin: string): string {
  return `${hanzi}|${pinyin}`;
}
