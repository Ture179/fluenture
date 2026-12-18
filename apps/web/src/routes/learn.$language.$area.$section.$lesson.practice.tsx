import { composeSession } from '@fluenture/lesson-engine';
import type { Lesson } from '@fluenture/content-schema';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useEffect, useMemo, useReducer, useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, ButtonLink } from '../components/Button';
import { Icon } from '../components/Icon';
import { findSection } from '../content/catalog';
import { ChoiceOptions, type OptionState } from '../practice/ChoiceOptions';
import { exerciseText } from '../practice/exerciseText';
import { FeedbackPanel } from '../practice/FeedbackPanel';
import { FillBlankSentence } from '../practice/FillBlankSentence';
import {
  askClaudeUrl,
  canCheck,
  initialPracticeState,
  isTyped,
  OPTION_KEYS,
  practiceReducer,
} from '../practice/practiceState';
import { PracticeSummary } from '../practice/PracticeSummary';
import { summarize } from '../practice/summary';

export const Route = createFileRoute('/learn/$language/$area/$section/$lesson/practice')({
  loader: ({ params, context }) => {
    const section = findSection(context.catalog, params.language, params.area, params.section);
    const lesson = context.lessons.get(params.lesson);
    if (!section || !lesson || !section.lessons.some((entry) => entry.id === lesson.id)) {
      throw notFound();
    }
    return { lesson };
  },
  component: PracticePage,
});

function PracticePage() {
  const { lesson } = Route.useLoaderData();
  // A new seed per session: every practice of the same lesson is different. "Repetir" picks a
  // new one, and the key starts the session over with fresh state.
  const [seed, setSeed] = useState(() => Date.now());
  return (
    <PracticeSession
      key={seed}
      lesson={lesson}
      seed={seed}
      onRepeat={() => {
        setSeed(Date.now());
      }}
    />
  );
}

interface PracticeSessionProps {
  lesson: Lesson;
  seed: number;
  onRepeat: () => void;
}

function PracticeSession({ lesson, seed, onRepeat }: PracticeSessionProps) {
  const { t } = useTranslation();
  const params = Route.useParams();

  const session = useMemo(() => composeSession(lesson.exercises, { seed }), [lesson, seed]);
  const reducer = useMemo(
    () => practiceReducer(session, { lessonId: lesson.id, language: lesson.language }),
    [session, lesson],
  );
  const [state, dispatch] = useReducer(reducer, undefined, () => initialPracticeState(Date.now()));
  const [askedClaude, setAskedClaude] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);

  const entry = session[state.index];
  const finished = state.index >= session.length;
  const checked = state.evaluation !== null;

  // Focus follows the flow: the input for typed exercises, then "Continuar" after checking.
  useEffect(() => {
    if (checked) continueRef.current?.focus();
    else inputRef.current?.focus();
  }, [checked, state.index]);

  // Number and letter keys choose an option (1 to 4, A to D), and Enter checks, unless typing.
  useEffect(() => {
    if (!entry?.options || checked) return;
    const options = entry.options;
    const onKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      )
        return;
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
  }, [entry, checked]);

  const sectionParams = { language: params.language, area: params.area, section: params.section };

  if (session.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-4 px-5">
        <h1 className="m-0 text-[28px] leading-tight font-black">{t('practice.title')}</h1>
        <p className="m-0 text-base text-muted">{t('practice.empty')}</p>
        <ButtonLink to="/learn/$language/$area/$section" params={sectionParams}>
          {t('practice.backToSection')}
        </ButtonLink>
      </main>
    );
  }

  if (finished) {
    return (
      <PracticeSummary
        summary={summarize(state.answers, lesson.items)}
        lang={lesson.language}
        actions={
          <>
            <ButtonLink
              to="/learn/$language/$area/$section"
              params={sectionParams}
              variant="secondary"
            >
              {t('practice.backToSection')}
            </ButtonLink>
            <Button fullWidth onClick={onRepeat}>
              {t('practice.summary.repeat')}
            </Button>
          </>
        }
      />
    );
  }

  if (!entry) return null;
  const { exercise, options } = entry;
  const typed = isTyped(entry);

  const stateOf = (option: string): OptionState => {
    if (!state.evaluation) return option === state.choice ? 'selected' : 'idle';
    if (option === exercise.answer) return 'correct';
    return option === state.choice ? 'incorrect' : 'idle';
  };

  const onSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canCheck(state, entry)) {
      setAskedClaude(false);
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
    window.open(askClaudeUrl(question), '_blank', 'noopener,noreferrer');
    setAskedClaude(true);
  };

  const filled = typed ? state.text : (state.choice ?? '');

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-bg text-text">
      <header className="flex h-16 flex-none items-center gap-2 px-3">
        <Link
          to="/learn/$language/$area/$section/$lesson"
          params={params}
          aria-label={t('practice.close')}
          className="flex size-11 items-center justify-center rounded-[14px] text-muted"
        >
          <Icon name="close" strokeWidth={2.4} />
        </Link>
        <div
          role="progressbar"
          aria-label={t('practice.progressLabel')}
          aria-valuemin={0}
          aria-valuemax={session.length}
          aria-valuenow={state.index + (checked ? 1 : 0)}
          className="h-3 flex-1 overflow-hidden rounded-full bg-subtle"
        >
          <div
            className="h-3 rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
            style={{
              width: `${String(((state.index + (checked ? 1 : 0)) / session.length) * 100)}%`,
            }}
          />
        </div>
        <span className="w-11 text-center text-[13px] font-extrabold text-muted">
          {t('practice.progress', { current: state.index + 1, total: session.length })}
        </span>
      </header>

      <form onSubmit={onSubmit} className="flex flex-1 flex-col">
        <main className="flex flex-1 flex-col gap-6 px-5 pt-4 pb-6">
          <div className="flex flex-col gap-2.5">
            <h1 className="m-0 text-[13px] leading-4 font-black tracking-wide text-muted uppercase">
              {exercise.type === 'fill-blank'
                ? (exercise.instruction ?? t('practice.chooseOption'))
                : t('practice.chooseOption')}
            </h1>
            {exercise.type === 'multiple-choice' ? (
              <p className="m-0 text-[22px] leading-[30px] font-black tracking-tight">
                {exercise.prompt}
              </p>
            ) : (
              <FillBlankSentence
                sentence={exercise.sentence}
                lang={lesson.language}
                typed={typed}
                value={filled}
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
              lang={lesson.language}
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
                setAskedClaude(false);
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
    </div>
  );
}
