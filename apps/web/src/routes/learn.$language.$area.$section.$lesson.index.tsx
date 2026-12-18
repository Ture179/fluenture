import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { AreaHeader } from '../components/AreaHeader';
import { areaPalette } from '../components/areaVisuals';
import { ButtonLink } from '../components/Button';
import { Icon } from '../components/Icon';
import { findSection } from '../content/catalog';
import { buildIntroPages, clampPage, focusItemsOf } from '../lesson/introPages';
import { IntroIdeaPage } from '../lesson/IntroIdeaPage';
import { IntroItemPage } from '../lesson/IntroItemPage';
import { IntroSummaryPage } from '../lesson/IntroSummaryPage';
import { useSpeech } from '../lesson/useSpeech';

interface IntroSearch {
  /** 1-based intro page. Kept in the URL so back, reload and links keep the place. */
  page?: number;
}

const HEADING_ID = 'intro-heading';

export const Route = createFileRoute('/learn/$language/$area/$section/$lesson/')({
  validateSearch: (search: Record<string, unknown>): IntroSearch => {
    const page = Number(search.page);
    return Number.isInteger(page) && page > 1 ? { page } : {};
  },
  loader: ({ params, context }) => {
    const section = findSection(context.catalog, params.language, params.area, params.section);
    const lesson = context.lessons.get(params.lesson);
    if (!section || !lesson || !section.lessons.some((entry) => entry.id === lesson.id)) {
      throw notFound();
    }
    return { lesson, sectionTitle: section.title };
  },
  component: LessonIntroPage,
});

function LessonIntroPage() {
  const { t } = useTranslation();
  const params = Route.useParams();
  const search = Route.useSearch();
  const { lesson, sectionTitle } = Route.useLoaderData();

  const pages = useMemo(() => buildIntroPages(lesson), [lesson]);
  const items = useMemo(() => focusItemsOf(lesson), [lesson]);
  const current = clampPage(search.page ?? 1, pages.length);
  const page = pages[current - 1] ?? { kind: 'idea' as const };
  const isLast = current === pages.length;

  const palette = areaPalette(lesson.area);
  const speech = useSpeech(lesson.language);
  const onListen = speech.available ? speech.speak : undefined;

  // Announce the new page to screen readers by moving focus to its title.
  useEffect(() => {
    document.getElementById(HEADING_ID)?.focus();
  }, [current]);

  const header = (() => {
    switch (page.kind) {
      case 'idea':
        return {
          eyebrow: t('lesson.ideaEyebrow', { area: t(`areas.${lesson.area}`) }),
          title: sectionTitle,
          subtitle: lesson.title,
        };
      case 'item':
        return {
          eyebrow: t('lesson.itemEyebrow', {
            kind: t(`lesson.kind.${page.item.kind}`),
            position: page.position,
            total: page.total,
          }),
          title: page.item.text,
          subtitle: t('lesson.meaning', { meaning: page.item.meaning }),
        };
      case 'summary':
        return {
          eyebrow: t('lesson.summaryEyebrow'),
          title: sectionTitle,
          subtitle: t('lesson.summarySubtitle'),
        };
    }
  })();

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col bg-bg text-text">
      <AreaHeader
        area={lesson.area}
        headingId={HEADING_ID}
        action={
          <>
            <Link
              to="/learn/$language/$area/$section"
              params={{ language: params.language, area: params.area, section: params.section }}
              aria-label={t('lesson.close')}
              className="flex size-11 flex-none items-center justify-center rounded-full text-white"
            >
              <Icon name="close" strokeWidth={2.6} />
            </Link>
            <div aria-hidden="true" className="grid flex-1 auto-cols-fr grid-flow-col gap-1.5">
              {pages.map((_, index) => (
                <span
                  // Pages have no identity beyond their position.
                  key={index}
                  className={`h-1.5 rounded-full ${index < current ? 'bg-white' : 'bg-white/30'}`}
                />
              ))}
            </div>
            <span className="flex-none text-[13px] font-extrabold">
              {t('lesson.step', { current, total: pages.length })}
            </span>
          </>
        }
        eyebrow={header.eyebrow}
        title={header.title}
        subtitle={header.subtitle}
      />

      <main className="flex-1 px-5 pt-6 pb-4">
        {page.kind === 'idea' ? (
          <IntroIdeaPage
            text={lesson.intro.idea.text}
            dialogue={lesson.intro.idea.dialogue}
            items={items}
            lang={lesson.language}
            accentClass={palette.text}
            highlightClass={palette.highlight}
            onListen={onListen}
          />
        ) : null}
        {page.kind === 'item' ? (
          <IntroItemPage
            item={page.item}
            lang={lesson.language}
            highlightClass={palette.highlight}
            onListen={onListen}
          />
        ) : null}
        {page.kind === 'summary' ? (
          <IntroSummaryPage
            summary={lesson.intro.summary}
            items={items}
            lang={lesson.language}
            accentClass={palette.text}
          />
        ) : null}
      </main>

      <footer className="sticky bottom-0 flex gap-2.5 bg-bg px-5 pt-4 pb-6">
        {current > 1 ? (
          <ButtonLink to="." search={{ page: current - 1 }} variant="secondary">
            {t('lesson.back')}
          </ButtonLink>
        ) : null}
        {isLast ? (
          <ButtonLink
            to="/learn/$language/$area/$section/$lesson/practice"
            params={params}
            fullWidth
          >
            {t('lesson.practice')}
          </ButtonLink>
        ) : (
          <ButtonLink to="." search={{ page: current + 1 }} fullWidth>
            {t('lesson.next')}
          </ButtonLink>
        )}
      </footer>
    </div>
  );
}
