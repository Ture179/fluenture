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
 * Novelty voices shipped with macOS and iOS. They are tagged as English and installed on the
 * device, but they are robotic or sing on purpose, so they must never read a lesson.
 */
const NOVELTY_VOICES = new Set([
  'albert',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'deranged',
  'fred',
  'good news',
  'hysterical',
  'jester',
  'junior',
  'kathy',
  'organ',
  'pipe organ',
  'princess',
  'ralph',
  'superstar',
  'trinoids',
  'whisper',
  'wobble',
  'zarvox',
]);

/** Words that browsers and systems put in the name of their high-quality voices. */
const QUALITY_MARKERS = ['premium', 'enhanced', 'natural', 'neural'];

/** Standard voices that sound good (Apple, Google, Microsoft). */
const GOOD_VOICES = [
  'samantha',
  'ava',
  'allison',
  'susan',
  'zoe',
  'evan',
  'nathan',
  'tom',
  'daniel',
  'karen',
  'moira',
  'tessa',
  'serena',
  'google us english',
  'google uk english',
  'microsoft aria',
  'microsoft jenny',
  'microsoft guy',
];

/** Voice name before any parenthesis: "Good News (English (US))" becomes "good news". */
function baseName(name: string): string {
  return (name.split('(')[0] ?? '').trim().toLowerCase();
}

export function isNoveltyVoice(voice: Pick<VoiceLike, 'name'>): boolean {
  return NOVELTY_VOICES.has(baseName(voice.name));
}

function quality(voice: VoiceLike): number {
  const name = voice.name.toLowerCase();
  let score = 0;
  if (QUALITY_MARKERS.some((marker) => name.includes(marker))) score += 8;
  if (GOOD_VOICES.some((good) => name.startsWith(good))) score += 4;
  // On-device voices also work offline.
  if (voice.localService) score += 2;
  if (voice.default) score += 1;
  return score;
}

/**
 * Best voice for a language, or undefined when the browser has none.
 * Never picks a novelty voice; prefers high-quality, well-known and on-device voices.
 * Offline, pass `onDeviceOnly` so only voices installed on the device are considered.
 */
export function pickVoice<T extends VoiceLike>(
  voices: readonly T[],
  language: string,
  { onDeviceOnly = false }: { onDeviceOnly?: boolean } = {},
): T | undefined {
  const wanted = baseLanguage(language);
  const candidates = voices.filter(
    (voice) =>
      baseLanguage(voice.lang) === wanted &&
      !isNoveltyVoice(voice) &&
      // Without connection, online voices fail silently.
      (!onDeviceOnly || voice.localService),
  );
  return [...candidates].sort((a, b) => quality(b) - quality(a))[0];
}
