import type { Evaluation } from '@fluenture/lesson-engine';
import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '../components/Icon';

/** What happened after "Tengo una duda": Claude opened, or (offline) the question was copied. */
export type AskedClaude = 'opened' | 'copied' | null;

interface FeedbackPanelProps {
  evaluation: Evaluation;
  explanation: string;
  onContinue: () => void;
  onAskClaude: () => void;
  askedClaude: AskedClaude;
  continueRef?: Ref<HTMLButtonElement>;
}

/** Result of a check: right or wrong, the one-sentence reason, and what to do next. */
export function FeedbackPanel({
  evaluation,
  explanation,
  onContinue,
  onAskClaude,
  askedClaude,
  continueRef,
}: FeedbackPanelProps) {
  const { t } = useTranslation();
  const { correct, nearMiss, expected } = evaluation;
  const heading = correct
    ? t('practice.correct')
    : nearMiss
      ? t('practice.nearMiss', { answer: expected })
      : t('practice.incorrect', { answer: expected });

  return (
    <section
      role="status"
      aria-live="polite"
      className={`flex flex-col gap-3.5 px-5 pt-5 pb-6 ${correct ? 'bg-correct-soft' : 'bg-incorrect-soft'}`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`flex size-10 flex-none items-center justify-center rounded-full text-white ${correct ? 'bg-correct-button' : 'bg-incorrect-button'}`}
        >
          <Icon name={correct ? 'check' : 'wrong'} size={22} strokeWidth={3} />
        </span>
        <div className="flex flex-col gap-1">
          <h2
            className={`m-0 text-xl leading-6 font-black ${correct ? 'text-correct' : 'text-incorrect'}`}
          >
            {heading}
          </h2>
          <p className="m-0 text-[15px] leading-[21px] font-semibold text-text">{explanation}</p>
        </div>
      </div>
      {askedClaude ? (
        <p className="m-0 text-sm text-muted">
          {t(askedClaude === 'opened' ? 'practice.askClaudeDone' : 'practice.askClaudeOffline')}
        </p>
      ) : null}
      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={onAskClaude}
          className={`h-13 cursor-pointer rounded-button border-2 border-b-4 bg-transparent px-4 text-[15px] font-extrabold ${correct ? 'border-correct-icon text-correct' : 'border-incorrect-icon text-incorrect'}`}
        >
          {t('practice.askClaude')}
        </button>
        <button
          ref={continueRef}
          type="button"
          onClick={onContinue}
          className={`h-13 flex-1 cursor-pointer rounded-button text-[17px] font-black tracking-wide text-white uppercase transition-transform duration-75 active:translate-y-1 motion-reduce:transition-none ${correct ? 'bg-correct-button shadow-[0_4px_0_var(--right-button-strong)]' : 'bg-incorrect-button shadow-[0_4px_0_var(--wrong-button-strong)]'} active:shadow-none`}
        >
          {t('practice.continue')}
        </button>
      </div>
    </section>
  );
}
