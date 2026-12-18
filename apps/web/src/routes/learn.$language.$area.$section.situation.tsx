import type { Item, Situation } from '@fluenture/content-schema';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useEffect, useMemo, useReducer, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button, ButtonLink } from '../components/Button';
import { Icon } from '../components/Icon';
import { findSection } from '../content/catalog';
import { useSpeech } from '../lesson/useSpeech';
import { Conversation } from '../practice/Conversation';
import { ExercisePlayer } from '../practice/ExercisePlayer';
import { PracticeHeader } from '../practice/PracticeHeader';
import { initialPracticeState, practiceReducer } from '../practice/practiceState';
import { useRecordAnswers } from '../practice/useRecordAnswers';
import { PracticeSummary } from '../practice/PracticeSummary';
import { situationSession, visibleConversation } from '../practice/situationSession';
import { summarize } from '../practice/summary';

export const Route = createFileRoute('/learn/$language/$area/$section/situation')({
  loader: ({ params, context }) => {
    const section = findSection(context.catalog, params.language, params.area, params.section);
    const situation = section?.situation ? context.situations.get(section.situation.id) : undefined;
    if (!section || !situation) throw notFound();
    // The summary names items of every lesson of the section.
    const items = section.lessons.flatMap((entry) => context.lessons.get(entry.id)?.items ?? []);
    return { situation, items };
  },
  component: SituationPage,
});

function SituationPage() {
  const { situation, items } = Route.useLoaderData();
  // A new seed per run shuffles the options; "Repetir" starts over with fresh state.
  const [seed, setSeed] = useState(() => Date.now());
  return (
    <SituationRun
      key={seed}
      situation={situation}
      items={items}
      seed={seed}
      onRepeat={() => {
        setSeed(Date.now());
      }}
    />
  );
}

interface SituationRunProps {
  situation: Situation;
  items: Item[];
  seed: number;
  onRepeat: () => void;
}

function SituationRun({ situation, items, seed, onRepeat }: SituationRunProps) {
  const { t } = useTranslation();
  const params = Route.useParams();

  const session = useMemo(() => situationSession(situation, seed), [situation, seed]);
  const reducer = useMemo(
    () => practiceReducer(session, { lessonId: situation.id, language: situation.language }),
    [session, situation],
  );
  const [state, dispatch] = useReducer(reducer, undefined, () => initialPracticeState(Date.now()));
  const { events } = Route.useRouteContext();
  useRecordAnswers(state.answers, events);
  const speech = useSpeech(situation.language);

  const entry = session[state.index];
  const checked = state.evaluation !== null;
  const conversation = useMemo(
    () => visibleConversation(situation, state.index),
    [situation, state.index],
  );

  // Keep the newest message in view as the conversation grows.
  useEffect(() => {
    const target = document.getElementById('situation-turn') as Partial<HTMLElement> | null;
    target?.scrollIntoView?.({ block: 'end', behavior: 'smooth' });
  }, [state.index]);

  const sectionLink = (
    <ButtonLink to="/learn/$language/$area/$section" params={params} variant="secondary">
      {t('practice.backToSection')}
    </ButtonLink>
  );

  if (!entry) {
    return (
      <PracticeSummary
        summary={summarize(state.answers, items)}
        lang={situation.language}
        actions={
          <>
            {sectionLink}
            <Button fullWidth onClick={onRepeat}>
              {t('practice.summary.repeat')}
            </Button>
          </>
        }
      />
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-bg text-text">
      <PracticeHeader
        close={
          <Link
            to="/learn/$language/$area/$section"
            params={params}
            aria-label={t('situation.close')}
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
        lang={situation.language}
        headingLevel="h2"
        before={
          <>
            <div className="flex flex-col gap-1">
              <span className="text-xs leading-4 font-black tracking-wider text-muted uppercase">
                {t('section.situationLabel')}
              </span>
              <h1 className="m-0 text-[22px] leading-7 font-black tracking-tight">
                {situation.title}
              </h1>
              <p className="m-0 text-[15px] leading-[21px] text-muted">{situation.setting}</p>
            </div>
            <Conversation
              lines={conversation}
              lang={situation.language}
              onListen={speech.available ? speech.speak : undefined}
            />
            <span id="situation-turn" aria-hidden="true" />
          </>
        }
      />
    </div>
  );
}
