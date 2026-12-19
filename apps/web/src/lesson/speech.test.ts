import { describe, expect, it } from 'vitest';

import { baseLanguage, isNoveltyVoice, pickVoice, type VoiceLike } from './speech';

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
  it('only considers voices installed on the device when offline', () => {
    const voices = [
      voice('en-US', 'Google US English'),
      voice('en-US', 'Eddy', { localService: true }),
    ];
    expect(pickVoice(voices, 'en')?.name).toBe('Google US English');
    expect(pickVoice(voices, 'en', { onDeviceOnly: true })?.name).toBe('Eddy');
    expect(
      pickVoice([voice('en-US', 'Google US English')], 'en', { onDeviceOnly: true }),
    ).toBeUndefined();
  });

  it('returns undefined when there is no voice for the language', () => {
    expect(pickVoice([voice('es-AR', 'Paulina'), voice('it-IT', 'Alice')], 'en')).toBeUndefined();
    expect(pickVoice<VoiceLike>([], 'en')).toBeUndefined();
  });

  it('matches any region of the language', () => {
    expect(pickVoice([voice('es-AR', 'Paulina'), voice('en-GB', 'Daniel')], 'en')?.name).toBe(
      'Daniel',
    );
  });

  it('never picks a novelty voice, even if it is the only local one', () => {
    const voices = [
      voice('en-US', 'Albert', { localService: true }),
      voice('en-US', 'Bad News', { localService: true }),
      voice('en-US', 'Google US English'),
    ];
    expect(pickVoice(voices, 'en')?.name).toBe('Google US English');
    expect(pickVoice(voices.slice(0, 2), 'en')).toBeUndefined();
  });

  it('prefers high-quality voices over standard and local ones', () => {
    const voices = [
      voice('en-US', 'Samantha', { localService: true, default: true }),
      voice('en-US', 'Ava (Premium)', { localService: true }),
      voice('en-US', 'Google US English'),
    ];
    expect(pickVoice(voices, 'en')?.name).toBe('Ava (Premium)');
  });

  it('prefers a well-known voice over an unknown local one', () => {
    const voices = [
      voice('en-US', 'Some Local Voice', { localService: true }),
      voice('en-US', 'Samantha', { localService: true }),
    ];
    expect(pickVoice(voices, 'en')?.name).toBe('Samantha');
  });

  it('recognizes novelty voices by name, ignoring case and parentheses', () => {
    expect(isNoveltyVoice({ name: 'Zarvox' })).toBe(true);
    expect(isNoveltyVoice({ name: 'good news (English (US))' })).toBe(true);
    expect(isNoveltyVoice({ name: 'Samantha' })).toBe(false);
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
