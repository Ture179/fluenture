import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { AreaHeader } from '../components/AreaHeader';
import { areaPalette } from '../components/areaVisuals';
import { ButtonLink } from '../components/Button';
import { Icon } from '../components/Icon';
import { findSection } from '../content/catalog';
import { focusItemsOf } from '../lesson/introPages';
import { IntroIdeaPage } from '../lesson/IntroIdeaPage';
import { IntroItemPage } from '../lesson/IntroItemPage';
import { IntroSummaryPage } from '../lesson/IntroSummaryPage';
import { SectionLevelContext } from '../lesson/sectionLevel';
import { useSpeech } from '../lesson/useSpeech';

/** "Apuntes" (spec section 3): the whole lesson intro on one page, to read any time. */
export const Route = createFileRoute('/learn/$language/$area/$section/$lesson/notes')({
  loader: ({ params, context }) => {
    const section = findSection(context.catalog, params.language, params.area, params.section);
    const lesson = context.lessons.get(params.lesson);
    if (!section || !lesson || !section.lessons.some((entry) => entry.id === lesson.id)) {
      throw notFound();
    }
    return { lesson, sectionTitle: section.title };
  },
  component: LessonNotesPage,
});

function LessonNotesPage() {
  const { t } = useTranslation();
  const params = Route.useParams();
  const { lesson, sectionTitle } = Route.useLoaderData();
  const items = useMemo(() => focusItemsOf(lesson), [lesson]);
  const palette = areaPalette(lesson.area);
  const speech = useSpeech(lesson.language);
  const onListen = speech.available ? speech.speak : undefined;

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-bg text-text">
      <AreaHeader
        area={lesson.area}
        action={
          <Link
            to="/notes"
            aria-label={t('notes.back')}
            className="flex size-11 flex-none items-center justify-center rounded-full text-white"
          >
            <Icon name="back" strokeWidth={2.6} />
          </Link>
        }
        eyebrow={t('notes.eyebrow', { area: t(`areas.${lesson.area}`) })}
        title={lesson.title}
        subtitle={sectionTitle}
      />

      <main className="flex flex-1 flex-col gap-9 px-5 pt-6 pb-8">
        <IntroIdeaPage
          text={lesson.intro.idea.text}
          dialogue={lesson.intro.idea.dialogue}
          items={items}
          lang={lesson.language}
          accentClass={palette.text}
          highlightClass={palette.highlight}
          onListen={onListen}
        />

        <SectionLevelContext value={3}>
          {items.map((item) => (
            <section
              key={item.id}
              aria-labelledby={`notes-${item.id}`}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-0.5 border-t-2 border-divider pt-6">
                <h2
                  id={`notes-${item.id}`}
                  lang={lesson.language}
                  className={`m-0 text-2xl leading-7 font-black ${palette.text}`}
                >
                  {item.text}
                </h2>
                <p className="m-0 text-[15px] font-bold text-muted">{item.meaning}</p>
              </div>
              <IntroItemPage
                item={item}
                lang={lesson.language}
                highlightClass={palette.highlight}
                onListen={onListen}
              />
            </section>
          ))}

          <section aria-labelledby="notes-summary" className="flex flex-col gap-4">
            <h2
              id="notes-summary"
              className="m-0 border-t-2 border-divider pt-6 text-2xl leading-7 font-black"
            >
              {t('lesson.summaryEyebrow')}
            </h2>
            <IntroSummaryPage
              summary={lesson.intro.summary}
              items={items}
              lang={lesson.language}
              accentClass={palette.text}
            />
          </section>
        </SectionLevelContext>

        <ButtonLink
          to="/learn/$language/$area/$section/$lesson/practice"
          params={params}
          variant="secondary"
        >
          {t('notes.practice')}
        </ButtonLink>
      </main>
    </div>
  );
}
