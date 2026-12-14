import { create } from 'zustand';
import { lessonLevels } from '../content';
import {
  db,
  seedContent,
  type PhraseRecord,
  type ProgressRecord,
  type WordRecord,
} from '../db/db';
import {
  DAY_MS,
  nextIntervalIndex,
  REVIEW_INTERVALS,
  type ReviewOutcome,
} from '../lib/review';

export interface LevelSummary {
  id: string;
  number: number;
  title: string;
  description: string;
  phraseCount: number;
}

export interface PhraseWordView {
  wordId: string;
  hanzi: string;
  pinyin: string;
  meaning: string;
}

export interface PhraseView extends PhraseRecord {
  words: PhraseWordView[];
}

type BootStatus = 'idle' | 'loading' | 'ready' | 'error';

interface AppState {
  bootStatus: BootStatus;
  bootError: string;
  levels: LevelSummary[];
  phrases: PhraseView[];
  wordsById: Record<string, WordRecord>;
  progress: Record<string, ProgressRecord>;
  boot: () => Promise<void>;
  markWordSeen: (wordId: string) => Promise<void>;
  markWordKnown: (wordId: string) => Promise<void>;
  addWordToReview: (wordId: string) => Promise<void>;
  reviewWord: (wordId: string, outcome: ReviewOutcome) => Promise<void>;
}

function newProgress(wordId: string, state: ProgressRecord['state']): ProgressRecord {
  return {
    wordId,
    state,
    inReview: 0,
    intervalIndex: -1,
    dueAt: null,
    lastReviewedAt: null,
    updatedAt: Date.now(),
  };
}

function replaceProgress(
  progress: Record<string, ProgressRecord>,
  record: ProgressRecord,
): Record<string, ProgressRecord> {
  return { ...progress, [record.wordId]: record };
}

async function loadContent() {
  const [phraseRows, wordRows, phraseWordRows, progressRows] = await Promise.all([
    db.phrases.toArray(),
    db.words.toArray(),
    db.phraseWords.toArray(),
    db.progress.toArray(),
  ]);

  const wordsById = Object.fromEntries(
    wordRows.map((word) => [word.id, word]),
  ) as Record<string, WordRecord>;

  const tokensByPhrase = new Map<
    string,
    Array<{ wordId: string; tokenIndex: number }>
  >();

  for (const row of phraseWordRows) {
    const tokens = tokensByPhrase.get(row.phraseId) ?? [];
    tokens.push({ wordId: row.wordId, tokenIndex: row.tokenIndex });
    tokensByPhrase.set(row.phraseId, tokens);
  }

  const phrases: PhraseView[] = phraseRows
    .sort(
      (left, right) =>
        left.levelNumber - right.levelNumber || left.order - right.order,
    )
    .map((phrase) => {
      const tokens = (tokensByPhrase.get(phrase.id) ?? []).sort(
        (left, right) => left.tokenIndex - right.tokenIndex,
      );

      return {
        ...phrase,
        words: tokens.map((token) => {
          const word = wordsById[token.wordId];
          if (!word) {
            throw new Error(`Missing word ${token.wordId} for ${phrase.id}`);
          }

          return {
            wordId: token.wordId,
            hanzi: word.hanzi,
            pinyin: word.pinyin,
            meaning: word.meaning,
          };
        }),
      };
    });

  const levels: LevelSummary[] = lessonLevels.map((level) => ({
    id: level.id,
    number: level.number,
    title: level.title,
    description: level.description,
    phraseCount: phrases.filter((phrase) => phrase.levelId === level.id).length,
  }));

  const progress = Object.fromEntries(
    progressRows.map((row) => [row.wordId, row]),
  ) as Record<string, ProgressRecord>;

  return { levels, phrases, wordsById, progress };
}

export const useAppStore = create<AppState>((set, get) => ({
  bootStatus: 'idle',
  bootError: '',
  levels: [],
  phrases: [],
  wordsById: {},
  progress: {},

  boot: async () => {
    if (get().bootStatus !== 'idle') {
      return;
    }

    set({ bootStatus: 'loading', bootError: '' });

    try {
      await seedContent();
      const content = await loadContent();
      set({ ...content, bootStatus: 'ready' });
    } catch (error) {
      set({
        bootStatus: 'error',
        bootError: error instanceof Error ? error.message : String(error),
      });
    }
  },

  markWordSeen: async (wordId) => {
    const current = get().progress[wordId];
    if (current && current.state !== 'unseen') {
      return;
    }

    const record: ProgressRecord = {
      ...(current ?? newProgress(wordId, 'seen')),
      state: 'seen',
      updatedAt: Date.now(),
    };

    await db.progress.put(record);
    set((state) => ({
      progress: replaceProgress(state.progress, record),
    }));
  },

  markWordKnown: async (wordId) => {
    const current = get().progress[wordId];
    if (current?.state === 'known') {
      return;
    }

    const record: ProgressRecord = {
      ...(current ?? newProgress(wordId, 'known')),
      state: 'known',
      inReview: 0,
      dueAt: null,
      updatedAt: Date.now(),
    };

    await db.progress.put(record);
    set((state) => ({
      progress: replaceProgress(state.progress, record),
    }));
  },

  addWordToReview: async (wordId) => {
    const current = get().progress[wordId];
    if (current?.state === 'known' || current?.inReview === 1) {
      return;
    }

    const now = Date.now();
    const record: ProgressRecord = {
      ...(current ?? newProgress(wordId, 'seen')),
      state: current?.state === 'unseen' || !current ? 'seen' : current.state,
      inReview: 1,
      intervalIndex: -1,
      dueAt: now,
      updatedAt: now,
    };

    await db.progress.put(record);
    set((state) => ({
      progress: replaceProgress(state.progress, record),
    }));
  },

  reviewWord: async (wordId, outcome) => {
    const current = get().progress[wordId];
    if (!current || current.inReview !== 1 || current.state === 'known') {
      return;
    }

    const now = Date.now();
    const intervalIndex = nextIntervalIndex(current.intervalIndex, outcome);
    const dueAt = now + REVIEW_INTERVALS[intervalIndex] * DAY_MS;
    const record: ProgressRecord = {
      ...current,
      intervalIndex,
      dueAt,
      lastReviewedAt: now,
      updatedAt: now,
    };

    await db.progress.put(record);
    set((state) => ({
      progress: replaceProgress(state.progress, record),
    }));
  },
}));
