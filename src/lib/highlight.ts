import { makeWordId } from './wordId';

export interface HighlightWord {
  hanzi: string;
  pinyin: string;
}

export interface HighlightPhrase {
  id: string;
  words: readonly HighlightWord[];
}

type StringList = ReadonlySet<string> | readonly string[];

function toSet(values: StringList): ReadonlySet<string> {
  return values instanceof Set ? values : new Set(values);
}

/**
 * Returns the indexes of words to underline for each visible phrase.
 *
 * Frequency is based on distinct phrases in `allPhrasesUpToCurrentLevel`,
 * never on substring matches. A word must appear in at least two phrases.
 */
export function computeHighlights(
  visiblePhrases: readonly HighlightPhrase[],
  allPhrasesUpToCurrentLevel: readonly HighlightPhrase[],
  knownWordIds: StringList,
  stoplist: StringList,
): Record<string, number[]> {
  const known = toSet(knownWordIds);
  const suppressed = toSet(stoplist);
  const phraseCounts = new Map<string, number>();

  // Count each word once per phrase. Two appearances in one phrase are one
  // contextual exposure, not two.
  for (const phrase of allPhrasesUpToCurrentLevel) {
    const wordsInPhrase = new Set<string>();

    for (const word of phrase.words) {
      wordsInPhrase.add(makeWordId(word.hanzi, word.pinyin));
    }

    for (const wordId of wordsInPhrase) {
      phraseCounts.set(wordId, (phraseCounts.get(wordId) ?? 0) + 1);
    }
  }

  const highlights: Record<string, number[]> = {};

  for (const phrase of visiblePhrases) {
    const indexes: number[] = [];

    phrase.words.forEach((word, index) => {
      const wordId = makeWordId(word.hanzi, word.pinyin);

      if (known.has(wordId) || suppressed.has(word.hanzi)) {
        return;
      }

      if ((phraseCounts.get(wordId) ?? 0) >= 2) {
        indexes.push(index);
      }
    });

    if (indexes.length > 0) {
      highlights[phrase.id] = indexes;
    }
  }

  return highlights;
}
