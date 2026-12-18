import { composeSession, computeItemStates, dueItems, localDayOf } from '@fluenture/lesson-engine';
import type { Lesson } from '@fluenture/content-schema';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useMemo, useReducer, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, ButtonLink } from '../components/Button';
import { Icon } from '../components/Icon';
import { findSection } from '../content/catalog';
import { ExercisePlayer } from '../practice/ExercisePlayer';
import { PracticeHeader } from '../practice/PracticeHeader';
import { initialPracticeState, practiceReducer } from '../practice/practiceState';
import { useRecordAnswers } from '../practice/useRecordAnswers';
import { PracticeSummary } from '../practice/PracticeSummary';
import { masteredItemIds, reviewCandidates } from '../practice/reviews';
import { summarize } from '../practice/summary';

export const Route = createFileRoute('/learn/$language/$area/$section/$lesson/practice')({
  loader: async ({ params, context }) => {
    const section = findSection(context.catalog, params.language, params.area, params.section);
    const lesson = context.lessons.get(params.lesson);
    if (!section || !lesson || !section.lessons.some((entry) => entry.id === lesson.id)) {
      throw notFound();
    }
    // Mastery and due reviews come from the answer event log (ADR 0009, 0010).
    const states = computeItemStates(await context.events.all());
    const due = dueItems(states, localDayOf(Date.now()));
    const others = [...context.lessons.values()];
    return {
      lesson,
      reviews: reviewCandidates(due, others, lesson.id, lesson.language),
      skipItemIds: masteredItemIds(lesson, states),
      // Reviews can name items of other lessons in the summary.
      items: others
        .filter((entry) => entry.language === lesson.language)
        .flatMap((entry) => entry.items),
    };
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

  const { reviews, skipItemIds, items } = Route.useLoaderData();
  const session = useMemo(
    () => composeSession(lesson.exercises, { seed, reviews, skipItemIds }),
    [lesson, seed, reviews, skipItemIds],
  );
  const reducer = useMemo(
    () => practiceReducer(session, { lessonId: lesson.id, language: lesson.language }),
    [session, lesson],
  );
  const [state, dispatch] = useReducer(reducer, undefined, () => initialPracticeState(Date.now()));
  const { events } = Route.useRouteContext();
  useRecordAnswers(state.answers, events);
  const entry = session[state.index];
  const finished = state.index >= session.length;
  const checked = state.evaluation !== null;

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
        summary={summarize(state.answers, items)}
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

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-bg text-text">
      <PracticeHeader
        close={
          <Link
            to="/learn/$language/$area/$section/$lesson"
            params={params}
            aria-label={t('practice.close')}
            className="flex size-11 items-center justify-center rounded-[14px] text-muted"
          >
            <Icon name="close" strokeWidth={2.4} />
          </Link>
        }
        done={state.index + (checked ? 1 : 0)}
        current={state.index + 1}
        total={session.length}
      />
      <ExercisePlayer
        entry={entry}
        state={state}
        dispatch={dispatch}
        lang={lesson.language}
        headingLevel="h1"
      />
    </div>
  );
}
