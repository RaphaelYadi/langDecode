import { describe, expect, it } from 'vitest';
import level01Json from '../src/content/levels/level_01_greetings.json';
import level02Json from '../src/content/levels/level_02_basic_questions.json';
import stoplistJson from '../src/content/stoplist.json';
import { computeHighlights, type HighlightPhrase } from '../src/lib/highlight';
import { makeWordId } from '../src/lib/wordId';
import type { LessonLevel } from '../src/content/types';

const level01 = level01Json as LessonLevel;
const level02 = level02Json as LessonLevel;
const stoplist = stoplistJson;

function phrase(
  id: string,
  words: Array<[hanzi: string, pinyin: string]>,
): HighlightPhrase {
  return {
    id,
    words: words.map(([hanzi, pinyin]) => ({ hanzi, pinyin })),
  };
}

describe('computeHighlights', () => {
  it('underlines a shared single-character word', () => {
    const phrases = [
      phrase('p1', [
        ['你', 'nǐ'],
        ['好', 'hǎo'],
      ]),
      phrase('p2', [
        ['你', 'nǐ'],
        ['吗', 'ma'],
      ]),
    ];

    expect(computeHighlights(phrases, phrases, [], stoplist)).toEqual({
      p1: [0],
      p2: [0],
    });
  });

  it('underlines shared multi-character words', () => {
    const phrases = [
      phrase('p1', [
        ['谢谢', 'xièxie'],
        ['你', 'nǐ'],
      ]),
      phrase('p2', [['谢谢', 'xièxie']]),
      phrase('p3', [['什么', 'shénme']]),
      phrase('p4', [['什么', 'shénme']]),
    ];

    expect(computeHighlights(phrases, phrases, [], stoplist)).toEqual({
      p1: [0],
      p2: [0],
      p3: [0],
      p4: [0],
    });
  });

  it('suppresses stoplisted words', () => {
    const phrases = [
      phrase('p1', [
        ['你', 'nǐ'],
        ['好', 'hǎo'],
        ['吗', 'ma'],
      ]),
      phrase('p2', [
        ['你', 'nǐ'],
        ['好', 'hǎo'],
        ['吗', 'ma'],
      ]),
    ];

    expect(computeHighlights(phrases, phrases, [], stoplist)).toEqual({
      p1: [0, 1],
      p2: [0, 1],
    });
  });

  it('suppresses Known words', () => {
    const phrases = [
      phrase('p1', [
        ['你', 'nǐ'],
        ['好', 'hǎo'],
      ]),
      phrase('p2', [
        ['你', 'nǐ'],
        ['好', 'hǎo'],
      ]),
    ];
    const known = new Set([makeWordId('你', 'nǐ')]);

    expect(computeHighlights(phrases, phrases, known, stoplist)).toEqual({
      p1: [1],
      p2: [1],
    });
  });

  it('does not underline a word that appears only once', () => {
    const phrases = [
      phrase('p1', [
        ['你', 'nǐ'],
        ['好', 'hǎo'],
      ]),
      phrase('p2', [['谢谢', 'xièxie']]),
    ];

    expect(computeHighlights(phrases, phrases, [], stoplist)).toEqual({});
  });

  it('never matches a single character inside a longer token', () => {
    const phrases = [
      phrase('p1', [
        ['你', 'nǐ'],
        ['好', 'hǎo'],
      ]),
      phrase('p2', [
        ['你们', 'nǐmen'],
        ['好', 'hǎo'],
      ]),
      phrase('p3', [['你', 'nǐ']]),
    ];

    expect(computeHighlights(phrases, phrases, [], stoplist)).toEqual({
      p1: [0, 1],
      p2: [1],
      p3: [0],
    });
  });

  it('counts distinct phrases, not repeated tokens in one phrase', () => {
    const phrases = [
      phrase('p1', [
        ['什么', 'shénme'],
        ['什么', 'shénme'],
      ]),
      phrase('p2', [['谢谢', 'xièxie']]),
    ];

    expect(computeHighlights(phrases, phrases, [], stoplist)).toEqual({});
  });

  it('uses earlier-level phrases for current-level underlining', () => {
    const earlier = phrase('l1', [['名字', 'míngzi']]);
    const current = phrase('l2', [
      ['他', 'tā'],
      ['叫', 'jiào'],
      ['名字', 'míngzi'],
    ]);

    expect(computeHighlights([current], [earlier, current], [], stoplist)).toEqual({
      l2: [2],
    });
  });

  it('matches the authored Level 1 seed exactly', () => {
    expect(
      computeHighlights(level01.phrases, level01.phrases, [], stoplist),
    ).toEqual({
      'l1-01': [0, 1],
      'l1-02': [0, 1],
      'l1-03': [0],
      'l1-04': [0, 1],
      'l1-05': [0, 2],
      'l1-06': [2],
      'l1-07': [1],
    });
  });

  it('proves cross-level highlighting in Level 2', () => {
    const all = [...level01.phrases, ...level02.phrases];

    expect(computeHighlights(level02.phrases, all, [], stoplist)).toEqual({
      'l2-01': [1],
      'l2-02': [0, 1, 2],
      'l2-03': [0, 1],
      'l2-04': [1, 2, 3],
      'l2-05': [3],
    });
  });
});
