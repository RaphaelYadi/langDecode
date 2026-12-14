import type { ProgressRecord } from '../db/db';

export const REVIEW_INTERVALS = [1, 3, 7, 14] as const;
export const DAY_MS = 24 * 60 * 60 * 1000;

export type ReviewOutcome = 'got-it' | 'again';

export function nextIntervalIndex(
  currentIndex: number,
  outcome: ReviewOutcome,
): number {
  if (outcome === 'again') {
    return 0;
  }

  return Math.min(currentIndex + 1, REVIEW_INTERVALS.length - 1);
}

export function dueReviewItems(
  progress: Record<string, ProgressRecord>,
  now = Date.now(),
): ProgressRecord[] {
  return Object.values(progress)
    .filter(
      (item) =>
        item.inReview === 1 &&
        item.state !== 'known' &&
        item.dueAt !== null &&
        item.dueAt <= now,
    )
    .sort((left, right) => (left.dueAt ?? 0) - (right.dueAt ?? 0));
}
