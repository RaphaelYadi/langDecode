import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { PhraseWordView } from '../store/useAppStore';
import { useAppStore } from '../store/useAppStore';

interface WordSheetProps {
  word: PhraseWordView;
  currentPhraseId: string;
  onClose: () => void;
}

export function WordSheet({ word, currentPhraseId, onClose }: WordSheetProps) {
  const phrases = useAppStore((state) => state.phrases);
  const progress = useAppStore((state) => state.progress[word.wordId]);
  const markWordKnown = useAppStore((state) => state.markWordKnown);
  const addWordToReview = useAppStore((state) => state.addWordToReview);
  const [busy, setBusy] = useState<'known' | 'review' | null>(null);
  const [error, setError] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  const otherPhrases = useMemo(
    () =>
      phrases.filter(
        (phrase) =>
          phrase.id !== currentPhraseId &&
          phrase.words.some((token) => token.wordId === word.wordId),
      ),
    [phrases, currentPhraseId, word.wordId],
  );

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  useEffect(() => {
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleClose]);

  const handleKnown = async () => {
    setError('');
    setBusy('known');

    try {
      await markWordKnown(word.wordId);
      handleClose();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
      setBusy(null);
    }
  };

  const handleReview = async () => {
    setError('');
    setBusy('review');

    try {
      await addWordToReview(word.wordId);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(null);
    }
  };

  const inReview = progress?.inReview === 1;

  return (
    <div className="sheet-layer">
      <button
        type="button"
        className="sheet-backdrop"
        aria-label="Close word details"
        onClick={handleClose}
      />
      <section
        className="word-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="sheet-grabber" aria-hidden="true" />
        <div className="sheet-topline">
          <span className="state-pill">
            {progress?.state === 'seen' ? 'Checked' : 'New word'}
          </span>
          <button
            ref={closeRef}
            type="button"
            className="icon-button"
            onClick={handleClose}
            aria-label="Close word details"
          >
            ×
          </button>
        </div>

        <header className="word-heading">
          <h2 id={titleId} lang="zh-CN">
            {word.hanzi}
          </h2>
          <p className="word-pinyin">{word.pinyin}</p>
          <p className="word-meaning">{word.meaning}</p>
        </header>

        <div className="sheet-actions">
          <button
            type="button"
            className="button button--primary"
            onClick={handleReview}
            disabled={inReview || busy !== null}
          >
            {inReview ? 'In review' : busy === 'review' ? 'Adding…' : 'Add to Review'}
          </button>
          <button
            type="button"
            className="button button--secondary"
            onClick={handleKnown}
            disabled={busy !== null}
          >
            {busy === 'known' ? 'Saving…' : 'Mark as Known'}
          </button>
        </div>

        <p className="sheet-hint" aria-live="polite">
          {inReview
            ? 'Queued for review. It stays underlined until you mark it Known.'
            : 'Mark it Known to remove its underline everywhere.'}
        </p>

        {error && (
          <p className="sheet-error" role="alert">
            Could not save that change. {error}
          </p>
        )}

        <section className="occurrences" aria-labelledby="occurrences-heading">
          <h3 id="occurrences-heading">
            {otherPhrases.length > 0 ? 'Also appears in' : 'Other phrases'}
          </h3>
          {otherPhrases.length === 0 ? (
            <p className="muted">No other phrases in this edition yet.</p>
          ) : (
            <ul>
              {otherPhrases.map((phrase) => (
                <li key={phrase.id}>
                  <p className="occurrence-level">
                    Level {phrase.levelNumber} · {phrase.levelTitle}
                  </p>
                  <p className="occurrence-hanzi" lang="zh-CN">
                    {phrase.words.map((token, index) =>
                      token.wordId === word.wordId ? (
                        <mark
                          className="context-word"
                          key={`${token.wordId}-${index}`}
                        >
                          {token.hanzi}
                        </mark>
                      ) : (
                        <span key={`${token.wordId}-${index}`}>{token.hanzi}</span>
                      ),
                    )}
                  </p>
                  <p className="occurrence-pinyin">{phrase.pinyin}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </section>
    </div>
  );
}
