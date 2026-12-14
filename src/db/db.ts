import Dexie, { type EntityTable } from 'dexie';
import { lessonLevels } from '../content';
import { makeWordId } from '../lib/wordId';

export type WordState = 'unseen' | 'seen' | 'known';

export interface PhraseRecord {
  id: string;
  levelId: string;
  levelNumber: number;
  levelTitle: string;
  order: number;
  hanzi: string;
  pinyin: string;
  english: string;
  audio?: string;
}

export interface WordRecord {
  id: string;
  hanzi: string;
  pinyin: string;
  meaning: string;
}

export interface PhraseWordRecord {
  id: string;
  phraseId: string;
  wordId: string;
  tokenIndex: number;
}

export interface ProgressRecord {
  wordId: string;
  state: WordState;
  inReview: 0 | 1;
  intervalIndex: number;
  dueAt: number | null;
  lastReviewedAt: number | null;
  updatedAt: number;
}

export interface EdgeRecord {
  id?: number;
  fromWordId: string;
  toWordId: string;
  type: string;
}

const db = new Dexie('phrasedecode') as Dexie & {
  phrases: EntityTable<PhraseRecord, 'id'>;
  words: EntityTable<WordRecord, 'id'>;
  phraseWords: EntityTable<PhraseWordRecord, 'id'>;
  progress: EntityTable<ProgressRecord, 'wordId'>;
  edges: EntityTable<EdgeRecord, 'id'>;
};

db.version(1).stores({
  phrases: 'id, levelId, levelNumber, order, [levelId+order]',
  words: 'id, hanzi',
  phraseWords:
    'id, phraseId, wordId, tokenIndex, [phraseId+tokenIndex], [wordId+phraseId]',
  progress: 'wordId, state, inReview, dueAt',
  edges: '++id, fromWordId, toWordId, type, [fromWordId+toWordId+type]',
});

const SEED_KEY = 'phrasedecode.seed-version';
const SEED_VERSION = '2';

export async function seedContent(): Promise<void> {
  const hasRows = (await db.phrases.count()) > 0;
  const isCurrent = localStorage.getItem(SEED_KEY) === SEED_VERSION;

  if (hasRows && isCurrent) {
    return;
  }

  const phraseRows: PhraseRecord[] = [];
  const wordRows = new Map<string, WordRecord>();
  const phraseWordRows: PhraseWordRecord[] = [];

  for (const level of lessonLevels) {
    level.phrases.forEach((phrase, phraseIndex) => {
      phraseRows.push({
        id: phrase.id,
        levelId: level.id,
        levelNumber: level.number,
        levelTitle: level.title,
        order: phraseIndex + 1,
        hanzi: phrase.hanzi,
        pinyin: phrase.pinyin,
        english: phrase.english,
        audio: phrase.audio,
      });

      phrase.words.forEach((word, tokenIndex) => {
        const wordId = makeWordId(word.hanzi, word.pinyin);
        const existing = wordRows.get(wordId);

        if (existing && existing.meaning !== word.meaning) {
          throw new Error(
            `Conflicting meanings for ${word.hanzi} (${wordId}) in ${phrase.id}`,
          );
        }

        wordRows.set(wordId, {
          id: wordId,
          hanzi: word.hanzi,
          pinyin: word.pinyin,
          meaning: word.meaning,
        });

        phraseWordRows.push({
          id: `${phrase.id}:${tokenIndex}`,
          phraseId: phrase.id,
          wordId,
          tokenIndex,
        });
      });
    });
  }

  await db.transaction(
    'rw',
    db.phrases,
    db.words,
    db.phraseWords,
    async () => {
      await Promise.all([
        db.phrases.clear(),
        db.words.clear(),
        db.phraseWords.clear(),
      ]);
      await db.phrases.bulkAdd(phraseRows);
      await db.words.bulkAdd([...wordRows.values()]);
      await db.phraseWords.bulkAdd(phraseWordRows);
    },
  );

  localStorage.setItem(SEED_KEY, SEED_VERSION);
}

export { db };
