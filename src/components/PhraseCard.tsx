import { useState } from 'react';
import type { ProgressRecord } from '../db/db';
import { playPhraseAudio } from '../lib/audio';
import type { PhraseView } from '../store/useAppStore';

interface PhraseCardProps {
  phrase: PhraseView;
  underlinedIndexes: readonly number[];
  progress: Record<string, ProgressRecord>;
  onWordClick: (wordId: string, phraseId: string) => void;
}

export function PhraseCard({
  phrase,
  underlinedIndexes,
  progress,
  onWordClick,
}: PhraseCardProps) {
  const [showEnglish, setShowEnglish] = useState(false);
  const [audioBusy, setAudioBusy] = useState(false);
  const [audioNotice, setAudioNotice] = useState('');
  const underlined = new Set(underlinedIndexes);

  const handleAudio = async () => {
    setAudioBusy(true);
    setAudioNotice('');

    try {
      const result = await playPhraseAudio(phrase.audio, phrase.hanzi);
      if (result === 'unavailable') {
        setAudioNotice('Audio unavailable on this device');
      }
    } finally {
      setAudioBusy(false);
    }
  };

  return (
    <article className="phrase-card">
      <p className="phrase-kicker">Phrase {phrase.order}</p>

      <p className="hanzi" lang="zh-CN">
        {phrase.words.map((word, index) => {
          if (!underlined.has(index)) {
            return (
              <span className="word" key={`${word.wordId}-${index}`}>
                {word.hanzi}
              </span>
            );
          }

          const state = progress[word.wordId]?.state ?? 'unseen';
          return (
            <button
              type="button"
              className={`word word-button word--${state === 'seen' ? 'seen' : 'unseen'}`}
              key={`${word.wordId}-${index}`}
              onClick={() => onWordClick(word.wordId, phrase.id)}
              aria-label={`${word.hanzi}, ${word.pinyin}. Show meaning.`}
            >
              {word.hanzi}
            </button>
          );
        })}
      </p>

      <p className="pinyin">{phrase.pinyin}</p>

      <div className="phrase-actions">
        <button
          type="button"
          className="text-button audio-button"
          onClick={handleAudio}
          disabled={audioBusy}
          aria-label={`Play audio for ${phrase.hanzi}`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="19"
            height="19"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M11 5 6.5 9H3v6h3.5L11 19V5Z" />
            <path d="M15 8.5a5 5 0 0 1 0 7" />
            <path d="M18 6a9 9 0 0 1 0 12" />
          </svg>
          <span>{audioBusy ? 'Loading…' : 'Listen'}</span>
        </button>

        <button
          type="button"
          className="text-button"
          aria-expanded={showEnglish}
          onClick={() => setShowEnglish((visible) => !visible)}
        >
          {showEnglish ? 'Hide English' : 'Show English'}
        </button>
      </div>

      {audioNotice && (
        <p className="audio-notice" role="status">
          {audioNotice}
        </p>
      )}

      {showEnglish && (
        <p className="english" lang="en">
          {phrase.english}
        </p>
      )}
    </article>
  );
}
