import { useCallback, useMemo, useState } from 'react';
import { PhraseCard } from '../components/PhraseCard';
import { WordSheet } from '../components/WordSheet';
import { stoplist } from '../content';
import { computeHighlights } from '../lib/highlight';
import { useAppStore } from '../store/useAppStore';

interface LevelScreenProps {
  levelId: string;
}

interface SelectedWord {
  wordId: string;
  phraseId: string;
}

export function LevelScreen({ levelId }: LevelScreenProps) {
  const levels = useAppStore((state) => state.levels);
  const phrases = useAppStore((state) => state.phrases);
  const progress = useAppStore((state) => state.progress);
  const markWordSeen = useAppStore((state) => state.markWordSeen);
  const [selected, setSelected] = useState<SelectedWord | null>(null);

  const level = levels.find((candidate) => candidate.id === levelId);
  const levelPhrases = useMemo(
    () => phrases.filter((phrase) => phrase.levelId === levelId),
    [phrases, levelId],
  );
  const allPhrasesUpToCurrentLevel = useMemo(
    () =>
      level
        ? phrases.filter(
            (phrase) => phrase.levelNumber <= level.number,
          )
        : [],
    [level, phrases],
  );
  const knownWordIds = useMemo(
    () =>
      new Set(
        Object.values(progress)
          .filter((word) => word.state === 'known')
          .map((word) => word.wordId),
      ),
    [progress],
  );
  const stoplistSet = useMemo(() => new Set(stoplist), []);
  const highlights = useMemo(
    () =>
      computeHighlights(
        levelPhrases,
        allPhrasesUpToCurrentLevel,
        knownWordIds,
        stoplistSet,
      ),
    [levelPhrases, allPhrasesUpToCurrentLevel, knownWordIds, stoplistSet],
  );

  const selectedWord = selected
    ? levelPhrases
        .flatMap((phrase) => phrase.words)
        .find((word) => word.wordId === selected.wordId)
    : undefined;

  const handleWordClick = useCallback(
    (wordId: string, phraseId: string) => {
      setSelected({ wordId, phraseId });
      void markWordSeen(wordId).catch(() => {
        // The sheet still opens if a local write fails; a later tap retries it.
      });
    },
    [markWordSeen],
  );

  const closeSheet = useCallback(() => setSelected(null), []);

  if (!level) {
    return (
      <main className="screen">
        <a className="back-link" href="#/">
          ← All levels
        </a>
        <section className="empty-state">
          <h1>Level not found</h1>
          <p>That level is not part of this edition.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="screen">
      <div className="topbar">
        <a className="back-link" href="#/">
          ← All levels
        </a>
        <span className="level-chip">Level {level.number}</span>
      </div>

      <header className="level-header">
        <p className="eyebrow">Pattern practice</p>
        <h1>{level.title}</h1>
        <p className="lede">{level.description}</p>
      </header>

      <aside className="legend" aria-label="Underline guide">
        <span>
          <span className="legend-word legend-word--unseen">词</span>
          new recurring
        </span>
        <span>
          <span className="legend-word legend-word--seen">词</span>
          checked
        </span>
      </aside>

      <section className="phrase-list" aria-label={`${level.title} phrases`}>
        {levelPhrases.map((phrase) => (
          <PhraseCard
            key={phrase.id}
            phrase={phrase}
            underlinedIndexes={highlights[phrase.id] ?? []}
            progress={progress}
            onWordClick={handleWordClick}
          />
        ))}
      </section>

      {selected && selectedWord && (
        <WordSheet
          word={selectedWord}
          currentPhraseId={selected.phraseId}
          onClose={closeSheet}
        />
      )}
    </main>
  );
}
