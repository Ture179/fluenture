import { useEffect, useRef } from 'react';

import type { EventStore } from '../storage/eventStore';
import type { AnswerRecord } from './practiceState';

/** Saves each new answer of a session to the event log, once, as soon as it is checked. */
export function useRecordAnswers(answers: readonly AnswerRecord[], store: EventStore): void {
  const saved = useRef(0);
  useEffect(() => {
    while (saved.current < answers.length) {
      const answer = answers[saved.current];
      saved.current += 1;
      if (answer) void store.append(answer);
    }
  }, [answers, store]);
}
