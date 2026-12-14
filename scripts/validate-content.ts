import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

interface LessonWord {
  hanzi: string;
  pinyin: string;
  meaning: string;
}

interface LessonPhrase {
  id: string;
  hanzi: string;
  pinyin: string;
  english: string;
  audio?: string;
  words: LessonWord[];
}

interface LessonLevel {
  id: string;
  number: number;
  title: string;
  description: string;
  phrases: LessonPhrase[];
}

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const levelsDir = join(root, 'src', 'content', 'levels');
const stoplistPath = join(root, 'src', 'content', 'stoplist.json');
const errors: string[] = [];
const phraseIds = new Set<string>();
const wordMeanings = new Map<string, string>();
let totalPhrases = 0;

const files = readdirSync(levelsDir)
  .filter((file) => file.endsWith('.json'))
  .sort();

if (files.length === 0) {
  errors.push('No lesson files found in src/content/levels.');
}

for (const file of files) {
  let level: LessonLevel;

  try {
    level = JSON.parse(readFileSync(join(levelsDir, file), 'utf8')) as LessonLevel;
  } catch (error) {
    errors.push(`${file}: invalid JSON (${String(error)})`);
    continue;
  }

  if (!level.id || !level.title || !Number.isInteger(level.number)) {
    errors.push(`${file}: level needs id, number, and title.`);
  }

  if (!Array.isArray(level.phrases) || level.phrases.length === 0) {
    errors.push(`${file}: level needs at least one phrase.`);
    continue;
  }

  for (const phrase of level.phrases) {
    totalPhrases += 1;
    const label = `${file} ${phrase.id || '<missing phrase id>'}`;

    if (!phrase.id || !phrase.hanzi || !phrase.pinyin || !phrase.english) {
      errors.push(`${label}: id, hanzi, pinyin, and english are required.`);
      continue;
    }

    if (phraseIds.has(phrase.id)) {
      errors.push(`${label}: duplicate phrase id.`);
    }
    phraseIds.add(phrase.id);

    if (!Array.isArray(phrase.words) || phrase.words.length === 0) {
      errors.push(`${label}: words must be a non-empty array.`);
      continue;
    }

    for (const [index, word] of phrase.words.entries()) {
      if (!word.hanzi || !word.pinyin || !word.meaning) {
        errors.push(`${label}: word ${index} needs hanzi, pinyin, and meaning.`);
      }

      const key = `${word.hanzi}|${word.pinyin}`;
      const previousMeaning = wordMeanings.get(key);
      if (previousMeaning && previousMeaning !== word.meaning) {
        errors.push(
          `${label}: ${word.hanzi} (${word.pinyin}) has conflicting meanings: "${previousMeaning}" vs "${word.meaning}".`,
        );
      }
      wordMeanings.set(key, word.meaning);
    }

    const joined = phrase.words.map((word) => word.hanzi).join('');
    if (joined !== phrase.hanzi) {
      errors.push(
        `${label}: words concatenate to "${joined}", expected "${phrase.hanzi}".`,
      );
    }
  }
}

try {
  const stoplist = JSON.parse(readFileSync(stoplistPath, 'utf8')) as unknown;
  if (
    !Array.isArray(stoplist) ||
    stoplist.some((entry) => typeof entry !== 'string')
  ) {
    errors.push('src/content/stoplist.json must be a JSON array of strings.');
  }
} catch (error) {
  errors.push(`Could not read stoplist.json (${String(error)})`);
}

if (errors.length > 0) {
  console.error('\nContent validation failed:\n');
  for (const error of errors) {
    console.error(`  ✗ ${error}`);
  }
  console.error(`\n${errors.length} error${errors.length === 1 ? '' : 's'} found.\n`);
  process.exit(1);
}

console.log(
  `✓ Content valid: ${files.length} levels, ${totalPhrases} phrases, ${wordMeanings.size} unique word tokens.`,
);
