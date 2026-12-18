import { describe, expect, it } from 'vitest';

import { testSituation } from '../test/situationFixture';
import { learnerLine, situationSession, visibleConversation } from './situationSession';

describe('situationSession', () => {
  it('keeps the turns in script order', () => {
    expect(situationSession(testSituation, 1).map((entry) => entry.exercise.id)).toEqual([
      'en.test.situation.turn-01',
      'en.test.situation.turn-02',
    ]);
  });

  it('shuffles options only, reproducibly', () => {
    const [first] = situationSession(testSituation, 3);
    expect([...(first?.options ?? [])].sort()).toEqual(
      ['During three years.', 'For three years.', 'Since three years.'].sort(),
    );
    expect(situationSession(testSituation, 3)).toEqual(situationSession(testSituation, 3));
    expect(situationSession(testSituation, 3)[1]?.options).toBeUndefined();
  });
});

describe('learnerLine', () => {
  it('is the answer, or the sentence with the blank filled', () => {
    const [turn1, turn2] = situationSession(testSituation, 1);
    if (!turn1 || !turn2) throw new Error('missing turns');
    expect(learnerLine(turn1.exercise)).toBe('For three years.');
    expect(learnerLine(turn2.exercise)).toBe('Since 2021.');
  });
});

describe('visibleConversation', () => {
  it('shows the lines before the current turn', () => {
    expect(visibleConversation(testSituation, 0)).toEqual([
      {
        kind: 'other',
        speaker: 'Sam',
        text: 'How long have you lived here?',
        translation: '¿Hace cuánto que vivís acá?',
      },
    ]);
  });

  it('shows earlier turns as the learner own lines', () => {
    expect(visibleConversation(testSituation, 1).map((line) => line.text)).toEqual([
      'How long have you lived here?',
      'For three years.',
      'Nice! Since when exactly?',
    ]);
  });

  it('shows the whole script when every turn is done', () => {
    expect(visibleConversation(testSituation, 2).map((line) => line.kind)).toEqual([
      'other',
      'mine',
      'other',
      'mine',
    ]);
  });
});
