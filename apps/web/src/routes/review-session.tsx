import { composeReviewSession, computeItemStates, localDayOf } from '@fluenture/lesson-engine';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useMemo, useReducer, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ButtonLink } from '../components/Button';
import { Icon } from '../components/Icon';
import { ExercisePlayer } from '../practice/ExercisePlayer';
import { PracticeHeader } from '../practice/PracticeHeader';
import { initialPracticeState, practiceReducer } from '../practice/practiceState';
import { PracticeSummary } from '../practice/PracticeSummary';
import { reviewOverview } from '../practice/reviews';
import { summarize } from '../practice/summary';
import { useRecordAnswers } from '../practice/useRecordAnswers';

/** Lesson id recorded on answers given in the Review tab. */
export const REVIEW_LESSON_ID = 'review';

export const Route = createFileRoute('/review-session')({
  loader: async ({ context }) => {
    const language = context.catalog.languages[0]?.code ?? 'en';
    const states = computeItemStates(await context.events.all());
    const lessons = [...context.lessons.values()];
    const { candidates } = reviewOverview(states, lessons, language, localDayOf(Date.now()));
    return {
      candidates,
      language,
      items: lessons
        .filter((lesson) => lesson.language === language)
        .flatMap((lesson) => lesson.items),
    };
  },
  component: ReviewSessionPage,
});

function ReviewSessionPage() {
  const { t } = useTranslation();
  const { candidates, language, items } = Route.useLoaderData();
  const { events } = Route.useRouteContext();
  const [seed] = useState(() => Date.now());

  const session = useMemo(() => composeReviewSession(candidates, { seed }), [candidates, seed]);
  const reducer = useMemo(
    () => practiceReducer(session, { lessonId: REVIEW_LESSON_ID, language }),
    [session, language],
  );
  const [state, dispatch] = useReducer(reducer, undefined, () => initialPracticeState(Date.now()));
  useRecordAnswers(state.answers, events);

  const entry = session[state.index];
  const back = (
    <ButtonLink to="/review" variant="secondary" fullWidth>
      {t('review.back')}
    </ButtonLink>
  );

  if (session.length === 0 || !entry) {
    return session.length === 0 ? (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-4 px-5">
        <h1 className="m-0 text-[28px] leading-tight font-black">{t('review.nothingTitle')}</h1>
        {back}
      </main>
    ) : (
      <PracticeSummary summary={summarize(state.answers, items)} lang={language} actions={back} />
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-bg text-text">
      <PracticeHeader
        close={
          <Link
            to="/review"
            aria-label={t('review.close')}
            className="flex size-11 items-center justify-center rounded-[14px] text-muted"
          >
            <Icon name="close" strokeWidth={2.4} />
          </Link>
        }
        done={state.index + (state.evaluation ? 1 : 0)}
        current={state.index + 1}
        total={session.length}
      />
      <ExercisePlayer
        entry={entry}
        state={state}
        dispatch={dispatch}
        lang={language}
        headingLevel="h1"
      />
    </div>
  );
}
