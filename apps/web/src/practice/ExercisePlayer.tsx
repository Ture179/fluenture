import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { useTranslation } from 'react-i18next';

import type { SessionExercise } from '@fluenture/lesson-engine';

import { ChoiceOptions, type OptionState } from './ChoiceOptions';
import { useOnline } from '../pwa/useOnline';
import { exerciseText } from './exerciseText';
import { FeedbackPanel, type AskedClaude } from './FeedbackPanel';
import { FillBlankSentence } from './FillBlankSentence';
import {
  askClaudeUrl,
  canCheck,
  isTyped,
  OPTION_KEYS,
  type PracticeAction,
  type PracticeState,
} from './practiceState';

interface ExercisePlayerProps {
  entry: SessionExercise;
  state: PracticeState;
  dispatch: Dispatch<PracticeAction>;
  lang: string;
  /** The instruction is the page title in practice, and a sub-heading in a Situation. */
  headingLevel: 'h1' | 'h2';
  /** Content above the exercise, such as a Situation's conversation. */
  before?: ReactNode;
}

/**
 * One exercise: prompt, options or text input, "Comprobar", and the feedback panel with
 * "Tengo una duda". Shared by lesson practice and Situation lessons. Keyboard: 1 to 4 or
 * A to D choose, Enter checks and continues.
 */
export function ExercisePlayer({
  entry,
  state,
  dispatch,
  lang,
  headingLevel,
  before,
}: ExercisePlayerProps) {
  const { t } = useTranslation();
  const online = useOnline();
  const [askedClaude, setAskedClaude] = useState<AskedClaude>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);

  const { exercise, options } = entry;
  const typed = isTyped(entry);
  const checked = state.evaluation !== null;

  // Focus follows the flow: the input for typed exercises, then "Continuar" after checking.
  useEffect(() => {
    if (checked) continueRef.current?.focus();
    else inputRef.current?.focus();
  }, [checked, state.index]);

  // Number and letter keys choose an option, and Enter checks, unless typing.
  useEffect(() => {
    if (!options || checked) return;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      if (event.key === 'Enter') {
        // Buttons handle Enter themselves; elsewhere it checks the chosen option. preventDefault
        // stops the same key press from also activating "Continuar", which gets focus right after.
        if (!(event.target instanceof HTMLButtonElement)) {
          event.preventDefault();
          dispatch({ type: 'check', now: Date.now() });
        }
        return;
      }
      const key = event.key.toUpperCase();
      const index = /^[1-9]$/.test(key) ? Number(key) - 1 : OPTION_KEYS.indexOf(key);
      const option = options[index];
      if (option !== undefined) dispatch({ type: 'choose', option });
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [options, checked, dispatch]);

  const stateOf = (option: string): OptionState => {
    if (!state.evaluation) return option === state.choice ? 'selected' : 'idle';
    if (option === exercise.answer) return 'correct';
    return option === state.choice ? 'incorrect' : 'idle';
  };

  const onSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canCheck(state, entry)) {
      setAskedClaude(null);
      dispatch({ type: 'check', now: Date.now() });
    }
  };

  const onAskClaude = () => {
    const question = t('practice.askClaudeQuestion', {
      exercise: exerciseText(exercise),
      given: typed ? state.text : (state.choice ?? ''),
      expected: exercise.answer,
      explanation: exercise.explanation,
    });
    // Missing outside secure contexts (plain http), even though the DOM types say otherwise.
    const clipboard = navigator.clipboard as Clipboard | undefined;
    void clipboard?.writeText(question).catch(() => undefined);
    // Offline, the question stays in the clipboard for later instead of opening a dead page.
    if (online) window.open(askClaudeUrl(question), '_blank', 'noopener,noreferrer');
    setAskedClaude(online ? 'opened' : 'copied');
  };

  const Heading = headingLevel;
  const instruction =
    exercise.type === 'fill-blank'
      ? (exercise.instruction ?? t('practice.chooseOption'))
      : t('practice.chooseOption');

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col">
      <main className="flex flex-1 flex-col gap-6 px-5 pt-4 pb-6">
        {before}
        <div className="flex flex-col gap-2.5">
          {entry.review ? (
            <span className="self-start rounded-full bg-subtle px-2.5 py-1 text-xs font-black tracking-wide text-nav-active uppercase">
              {t('practice.review')}
            </span>
          ) : null}
          <Heading className="m-0 text-[13px] leading-4 font-black tracking-wide text-muted uppercase">
            {instruction}
          </Heading>
          {exercise.type === 'multiple-choice' ? (
            <p className="m-0 text-[22px] leading-[30px] font-black tracking-tight">
              {exercise.prompt}
            </p>
          ) : (
            <FillBlankSentence
              sentence={exercise.sentence}
              lang={lang}
              typed={typed}
              value={typed ? state.text : (state.choice ?? '')}
              disabled={checked}
              onType={(text) => {
                dispatch({ type: 'type', text });
              }}
              inputRef={inputRef}
              answerLength={exercise.answer.length}
            />
          )}
        </div>

        {options ? (
          <ChoiceOptions
            options={options}
            lang={lang}
            stateOf={stateOf}
            disabled={checked}
            onChoose={(option) => {
              dispatch({ type: 'choose', option });
            }}
          />
        ) : null}
      </main>

      <footer className="sticky bottom-0 flex-none">
        {state.evaluation ? (
          <FeedbackPanel
            evaluation={state.evaluation}
            explanation={exercise.explanation}
            onContinue={() => {
              setAskedClaude(null);
              dispatch({ type: 'next', now: Date.now() });
            }}
            onAskClaude={onAskClaude}
            askedClaude={askedClaude}
            continueRef={continueRef}
          />
        ) : (
          <div className="border-t-2 border-divider bg-bg px-5 pt-4 pb-6">
            <button
              type="submit"
              disabled={!canCheck(state, entry)}
              className="h-13 w-full cursor-pointer rounded-button bg-primary text-[17px] font-black tracking-wide text-white uppercase shadow-[0_4px_0_var(--primary-strong)] transition-transform duration-75 active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted disabled:shadow-none disabled:active:translate-y-0 motion-reduce:transition-none"
            >
              {t('practice.check')}
            </button>
          </div>
        )}
      </footer>
    </form>
  );
}
