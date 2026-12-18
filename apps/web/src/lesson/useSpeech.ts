import { useCallback, useEffect, useState } from 'react';

import { pickVoice } from './speech';

function synthesis(): SpeechSynthesis | undefined {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis
    : undefined;
}

/**
 * Reads sentences aloud in the lesson language. `available` is false when the browser has
 * no voice for it, so callers hide the audio buttons instead of offering a broken action.
 */
export function useSpeech(language: string): { available: boolean; speak: (text: string) => void } {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | undefined>(() =>
    pickVoice(synthesis()?.getVoices() ?? [], language),
  );

  useEffect(() => {
    const speech = synthesis();
    if (!speech) return;
    // Voices often load asynchronously; pick again when the list changes.
    const update = () => {
      setVoice(pickVoice(speech.getVoices(), language));
    };
    update();
    speech.addEventListener('voiceschanged', update);
    return () => {
      speech.removeEventListener('voiceschanged', update);
    };
  }, [language]);

  const speak = useCallback(
    (text: string) => {
      const speech = synthesis();
      if (!speech || !voice) return;
      speech.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.95;
      speech.speak(utterance);
    },
    [voice],
  );

  return { available: voice !== undefined, speak };
}
