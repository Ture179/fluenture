/**
 * Choosing a speech synthesis voice for the lesson language (spec section 11:
 * browser speech synthesis). Pure, so it can be tested without a browser.
 */
export interface VoiceLike {
  lang: string;
  name: string;
  default: boolean;
  localService: boolean;
}

/** Language part of a BCP 47 tag, lowercased: "en-US" and "en_GB" become "en". */
export function baseLanguage(tag: string): string {
  return tag.toLowerCase().split(/[-_]/)[0] ?? '';
}

/**
 * Best voice for a language, or undefined when the browser has none.
 * Prefers voices that run on the device (they also work offline), then the default one.
 */
export function pickVoice<T extends VoiceLike>(
  voices: readonly T[],
  language: string,
): T | undefined {
  const wanted = baseLanguage(language);
  const matching = voices.filter((voice) => baseLanguage(voice.lang) === wanted);
  const score = (voice: T) => (voice.localService ? 2 : 0) + (voice.default ? 1 : 0);
  return [...matching].sort((a, b) => score(b) - score(a))[0];
}
