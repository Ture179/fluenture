import { describe, expect, it } from 'vitest';

import { baseLanguage, pickVoice, type VoiceLike } from './speech';

function voice(lang: string, name: string, extra: Partial<VoiceLike> = {}): VoiceLike {
  return { lang, name, default: false, localService: false, ...extra };
}

describe('baseLanguage', () => {
  it.each([
    ['en-US', 'en'],
    ['en_GB', 'en'],
    ['EN', 'en'],
    ['es-AR', 'es'],
  ])('%s is %s', (tag, expected) => {
    expect(baseLanguage(tag)).toBe(expected);
  });
});

describe('pickVoice', () => {
  it('returns undefined when there is no voice for the language', () => {
    expect(pickVoice([voice('es-AR', 'Paulina'), voice('it-IT', 'Alice')], 'en')).toBeUndefined();
    expect(pickVoice<VoiceLike>([], 'en')).toBeUndefined();
  });

  it('matches any region of the language', () => {
    expect(pickVoice([voice('es-AR', 'Paulina'), voice('en-GB', 'Daniel')], 'en')?.name).toBe(
      'Daniel',
    );
  });

  it('prefers a voice that runs on the device, then the default one', () => {
    const voices = [
      voice('en-US', 'Remote default', { default: true }),
      voice('en-US', 'Local', { localService: true }),
      voice('en-GB', 'Remote'),
    ];
    expect(pickVoice(voices, 'en')?.name).toBe('Local');
    expect(pickVoice(voices.slice(0, 1).concat(voices.slice(2)), 'en')?.name).toBe(
      'Remote default',
    );
  });
});
