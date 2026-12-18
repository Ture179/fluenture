import type { FocusItem, Intro } from '@fluenture/content-schema';
import { useTranslation } from 'react-i18next';

import { MistakeBlock } from './MistakeBlock';

interface IntroSummaryPageProps {
  summary: Intro['summary'];
  items: FocusItem[];
  lang: string;
  accentClass: string;
}

/** Last page: comparison table, the shared key point and the common mistake. */
export function IntroSummaryPage({ summary, items, lang, accentClass }: IntroSummaryPageProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      {summary.table ? (
        <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-[20px] border-2 border-b-4 border-border bg-surface text-[15px] leading-5">
          <thead>
            <tr>
              <th scope="col" className="w-24 border-b-2 border-divider py-3 pl-3.5 text-left">
                <span className="sr-only">{t('lesson.tableAspect')}</span>
              </th>
              {items.map((item) => (
                <th
                  key={item.id}
                  scope="col"
                  lang={lang}
                  className={`border-b-2 border-divider px-2.5 py-3 text-left text-xl font-black ${accentClass}`}
                >
                  {item.text}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {summary.table.rows.map((row, rowIndex) => {
              const border =
                rowIndex < (summary.table?.rows.length ?? 0) - 1 ? 'border-b-2 border-divider' : '';
              return (
                <tr key={row.label}>
                  <th
                    scope="row"
                    className={`py-3 pl-3.5 text-left text-xs font-black tracking-wide text-muted uppercase ${border}`}
                  >
                    {row.label}
                  </th>
                  {row.values.map((value, index) => (
                    <td
                      key={items[index]?.id ?? index}
                      className={`px-2.5 py-3 font-bold ${border}`}
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}

      <p className="m-0 rounded-[18px] bg-subtle px-4 py-3.5 text-[15px] leading-[22px] font-bold">
        <strong className={accentClass}>{t('lesson.keyPoint')}</strong> {summary.keyPoint.text}
      </p>

      {summary.commonMistake ? (
        <MistakeBlock mistake={summary.commonMistake} lang={lang} id="intro-summary-mistake" />
      ) : null}
    </div>
  );
}
