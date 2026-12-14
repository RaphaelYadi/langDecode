export interface LessonWord {
  hanzi: string;
  pinyin: string;
  meaning: string;
}

export interface LessonPhrase {
  id: string;
  hanzi: string;
  pinyin: string;
  english: string;
  audio?: string;
  words: LessonWord[];
}

export interface LessonLevel {
  id: string;
  number: number;
  title: string;
  description: string;
  phrases: LessonPhrase[];
}
