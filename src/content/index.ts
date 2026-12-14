import stoplistJson from './stoplist.json';
import type { LessonLevel } from './types';

const levelModules = import.meta.glob('./levels/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, LessonLevel>;

export const lessonLevels: LessonLevel[] = Object.values(levelModules).sort(
  (left, right) => left.number - right.number,
);

export const stoplist: readonly string[] = stoplistJson;
