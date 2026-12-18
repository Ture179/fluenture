import type { FocusItem } from '@fluenture/content-schema';
import { useTranslation } from 'react-i18next';

import { ExampleList } from './ExampleList';
import { MistakeBlock } from './MistakeBlock';
import { SectionLabel } from './SectionLabel';

interface IntroItemPageProps {
  item: FocusItem;
  lang: string;
  highlightClass: string;
  onListen?: ((text: string) => void) | undefined;
}

/** One page per focus item, always with the same sections (ADR 0005). */
export function IntroItemPage({ item, lang, highlightClass, onListen }: IntroItemPageProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="intro-what" className="flex flex-col gap-1">
        <SectionLabel id="intro-what">{t('lesson.whatItIs')}</SectionLabel>
        <p className="m-0 text-base leading-[23px] font-semibold">{item.explanation}</p>
      </section>

      {item.goesWith ? (
        <section aria-labelledby="intro-goes-with" className="flex flex-col gap-2">
          <SectionLabel id="intro-goes-with">{t('lesson.goesWith')}</SectionLabel>
          <ul lang={lang} className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {item.goesWith.map((word) => (
              <li
                key={word}
                className="flex h-[30px] items-center rounded-full bg-subtle px-3 text-sm font-bold"
              >
                {word}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ExampleList
        examples={item.examples}
        lang={lang}
        highlightClass={highlightClass}
        onListen={onListen}
      />

      {item.commonMistake ? (
        <MistakeBlock mistake={item.commonMistake} lang={lang} id="intro-item-mistake" />
      ) : null}
    </div>
  );
}
