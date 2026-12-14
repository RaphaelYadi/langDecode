export type AudioResult = 'bundled' | 'tts' | 'unavailable';

let currentAudio: HTMLAudioElement | null = null;

export function stopAudio(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.removeAttribute('src');
    currentAudio.load();
    currentAudio = null;
  }

  if (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window
  ) {
    window.speechSynthesis.cancel();
  }
}

async function tryBundledAudio(path: string): Promise<boolean> {
  const audio = new Audio(path);
  audio.preload = 'auto';
  stopAudio();
  currentAudio = audio;

  try {
    await audio.play();
    return true;
  } catch {
    if (currentAudio === audio) {
      currentAudio = null;
    }
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    return false;
  }
}

function trySpeechSynthesis(text: string): boolean {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return false;
  }

  try {
    stopAudio();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.85;
    utterance.pitch = 1;

    const chineseVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith('zh'));
    if (chineseVoice) {
      utterance.voice = chineseVoice;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

/**
 * Uses the browser's on-device speech synthesis. An optional bundled file is
 * only used on devices that expose no speech synthesis implementation.
 * Never throws.
 */
export async function playPhraseAudio(
  audioPath: string | undefined,
  hanzi: string,
): Promise<AudioResult> {
  if (trySpeechSynthesis(hanzi)) {
    return 'tts';
  }

  if (audioPath) {
    const played = await tryBundledAudio(audioPath);
    if (played) {
      return 'bundled';
    }
  }

  return 'unavailable';
}
