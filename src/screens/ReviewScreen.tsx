import { useEffect, useMemo, useState } from 'react';
import { dueReviewItems, REVIEW_INTERVALS } from '../lib/review';
import { useAppStore } from '../store/useAppStore';

export function ReviewScreen() {
  const progress = useAppStore((state) => state.progress);
  const wordsById = useAppStore((state) => state.wordsById);
  const reviewWord = useAppStore((state) => state.reviewWord);
  const [revealed, setRevealed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const due = useMemo(
    () => dueReviewItems(progress, now),
    [progress, now],
  );
  const current = due[0];
  const word = current ? wordsById[current.wordId] : undefined;
  const nextDays = current
    ? REVIEW_INTERVALS[
        Math.min(current.intervalIndex + 1, REVIEW_INTERVALS.length - 1)
      ]
    : 1;

  useEffect(() => {
    setRevealed(false);
    setError('');
  }, [current?.wordId]);

  const grade = async (outcome: 'got-it' | 'again') => {
    if (!current || busy) {
      return;
    }

    setBusy(true);
    setError('');

    try {
      await reviewWord(current.wordId, outcome);
      setNow(Date.now());
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="screen review-screen">
      <div className="topbar">
        <a className="back-link" href="#/">
          ← All levels
        </a>
        <span className="level-chip">
          {due.length} due
        </span>
      </div>

      <header className="level-header">
        <p className="eyebrow">Recall, not recognition</p>
        <h1>Review</h1>
        <p className="lede">
          Say the meaning before you reveal it. A correct answer moves the word
          further up the interval ladder.
        </p>
      </header>

      {!current || !word ? (
        <section className="empty-state review-empty">
          <span className="empty-mark" aria-hidden="true">
            净
          </span>
          <h2>No reviews due</h2>
          <p>
            Add words from a phrase sheet with <strong>Add to Review</strong>.
            They become due immediately, then follow a 1, 3, 7, and 14 day
            schedule.
          </p>
          <a className="button button--primary empty-action" href="#/">
            Back to lessons
          </a>
        </section>
      ) : (
        <section className="review-card" aria-live="polite">
          <p className="review-progress">
            {due.length} word{due.length === 1 ? '' : 's'} due · interval{' '}
            {REVIEW_INTERVALS[current.intervalIndex] ?? 1} day
            {(REVIEW_INTERVALS[current.intervalIndex] ?? 1) === 1 ? '' : 's'}
          </p>

          <div className="review-hanzi" lang="zh-CN">
            {word.hanzi}
          </div>

          {!revealed ? (
            <div className="review-reveal">
              <p className="review-prompt">What does this mean?</p>
              <button
                type="button"
                className="button button--primary review-reveal-button"
                onClick={() => setRevealed(true)}
              >
                Reveal meaning
              </button>
            </div>
          ) : (
            <div className="review-answer">
              <p className="review-pinyin">{word.pinyin}</p>
              <p className="review-meaning">{word.meaning}</p>
              <p className="review-hint">
                Got it → next review in {nextDays} day{nextDays === 1 ? '' : 's'}.
                Again → back to a 1 day interval.
              </p>
            </div>
          )}

          {revealed && (
            <div className="review-grades">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => void grade('again')}
                disabled={busy}
              >
                Again
              </button>
              <button
                type="button"
                className="button button--primary"
                onClick={() => void grade('got-it')}
                disabled={busy}
              >
                Got it
              </button>
            </div>
          )}

          {error && (
            <p className="sheet-error" role="alert">
              Could not save that review. {error}
            </p>
          )}
        </section>
      )}
    </main>
  );
}
