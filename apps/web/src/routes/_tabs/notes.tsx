import { createFileRoute, Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { Icon } from '../../components/Icon';
import { AREA_ICONS, areaPalette } from '../../components/areaVisuals';

/** "Apuntes" tab: every lesson intro, by area and section, to read without practicing. */
export const Route = createFileRoute('/_tabs/notes')({
  component: NotesPage,
});

function NotesPage() {
  const { t } = useTranslation();
  const { catalog } = Route.useRouteContext();
  // One learning language for now; it stays data, never hard-coded.
  const language = catalog.languages[0];
  const areas = language?.areas.filter((entry) => entry.sections.length > 0) ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-[26px] leading-tight font-black">{t('notes.title')}</h1>
        <p className="m-0 text-[15px] text-muted">{t('notes.intro')}</p>
      </div>

      {language
        ? areas.map(({ area, sections }) => (
            <section key={area} aria-labelledby={`notes-${area}`} className="flex flex-col gap-3">
              <h2
                id={`notes-${area}`}
                className="m-0 flex items-center gap-2.5 text-[19px] font-black"
              >
                <span
                  className={`flex size-8 items-center justify-center rounded-[10px] text-white ${areaPalette(area).header}`}
                >
                  <Icon name={AREA_ICONS[area]} size={18} />
                </span>
                {t(`areas.${area}`)}
              </h2>
              {sections.map((section) => (
                <div key={section.id} className="flex flex-col gap-1.5">
                  <h3 className="m-0 text-xs font-black tracking-wider text-muted uppercase">
                    {section.title}
                  </h3>
                  <ul className="m-0 list-none overflow-hidden rounded-[20px] border-2 border-b-4 border-border bg-surface p-0">
                    {section.lessons.map((lesson, index) => (
                      <li key={lesson.id} className={index > 0 ? 'border-t-2 border-divider' : ''}>
                        <Link
                          to="/learn/$language/$area/$section/$lesson/notes"
                          params={{
                            language: language.code,
                            area,
                            section: section.id,
                            lesson: lesson.id,
                          }}
                          aria-label={t('notes.open', { lesson: lesson.title })}
                          className="flex min-h-[56px] items-center gap-3 px-4 py-3 text-text no-underline"
                        >
                          <span className="min-w-0 flex-1 text-base leading-[22px] font-extrabold">
                            {lesson.title}
                          </span>
                          <Icon name="chevron" size={18} className="text-muted" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))
        : null}
    </div>
  );
}
