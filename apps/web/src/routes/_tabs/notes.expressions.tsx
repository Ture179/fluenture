import { computeItemStates } from '@fluenture/lesson-engine';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '../../components/Icon';
import { savedExpressions, searchExpressions } from '../../progress/myExpressions';

/** "My expressions" (spec section 9): everything practiced, saved automatically, searchable. */
export const Route = createFileRoute('/_tabs/notes/expressions')({
  loader: async ({ context }) => {
    // One learning language for now; it stays data, never hard-coded.
    const language = context.catalog.languages[0]?.code ?? 'en';
    const states = computeItemStates(await context.events.all());
    return savedExpressions(context.lessons.values(), context.catalog, states, language);
  },
  component: MyExpressionsPage,
});

function MyExpressionsPage() {
  const { t } = useTranslation();
  const saved = Route.useLoaderData();
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchExpressions(saved, query), [saved, query]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Link
          to="/notes"
          className="-ml-1 flex w-fit items-center gap-1 text-sm font-extrabold text-nav-active no-underline"
        >
          <Icon name="back" size={18} />
          {t('notes.title')}
        </Link>
        <h1 className="m-0 text-[26px] leading-tight font-black">{t('expressions.title')}</h1>
        <p className="m-0 text-[15px] text-muted">{t('expressions.intro')}</p>
      </div>

      {saved.length === 0 ? (
        <p className="m-0 rounded-3xl bg-subtle p-5 text-[15px] text-muted">
          {t('expressions.empty')}
        </p>
      ) : (
        <>
          <label className="flex flex-col gap-1.5">
            <span className="sr-only">{t('expressions.searchLabel')}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
              placeholder={t('expressions.searchPlaceholder')}
              className="h-12 rounded-2xl border-2 border-border bg-surface px-4 text-base font-semibold text-text placeholder:text-muted focus:border-nav-active focus:outline-none"
            />
          </label>

          <p aria-live="polite" className="m-0 text-sm font-bold text-muted">
            {t('expressions.count', { count: results.length })}
          </p>

          {results.length > 0 ? (
            <ul className="m-0 list-none overflow-hidden rounded-[20px] border-2 border-b-4 border-border bg-surface p-0">
              {results.map((entry, index) => {
                const example = entry.item.examples[0];
                return (
                  <li key={entry.item.id} className={index > 0 ? 'border-t-2 border-divider' : ''}>
                    <Link
                      to="/learn/$language/$area/$section/$lesson/notes"
                      params={{
                        language: entry.language,
                        area: entry.area,
                        section: entry.section,
                        lesson: entry.lessonId,
                      }}
                      className="flex flex-col gap-1 px-4 py-3.5 text-text no-underline"
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span lang={entry.language} className="text-lg leading-6 font-black">
                          {entry.item.text}
                        </span>
                        <span className="flex-none text-xs font-extrabold text-muted">
                          {t(`expressions.mastery.${entry.mastery}`)}
                        </span>
                      </span>
                      <span className="text-[15px] leading-5 font-bold">{entry.item.meaning}</span>
                      {example ? (
                        <span lang={entry.language} className="text-sm leading-5 text-muted">
                          {example.text}
                        </span>
                      ) : null}
                      <span className="text-xs font-bold text-muted">
                        {t(`areas.${entry.area}`)} · {entry.sectionTitle}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </>
      )}
    </div>
  );
}
