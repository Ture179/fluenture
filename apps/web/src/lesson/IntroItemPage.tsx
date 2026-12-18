import type { FocusItem } from '@fluenture/content-schema';
import { useTranslation } from 'react-i18next';

import { Icon } from '../components/Icon';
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
      {item.pronunciation ? (
        <section
          aria-labelledby="intro-sound"
          className="flex items-center gap-3 rounded-[18px] bg-subtle px-4 py-3"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <SectionLabel id="intro-sound">{t('lesson.pronunciation')}</SectionLabel>
            <span className="text-lg leading-6 font-black">{item.pronunciation}</span>
          </div>
          {onListen ? (
            <button
              type="button"
              aria-label={t('lesson.listenWord', { text: item.text })}
              onClick={() => {
                onListen(item.text);
              }}
              className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-[14px] border-2 border-b-4 border-border bg-surface text-nav-active active:border-b-2"
            >
              <Icon name="audio" size={20} />
            </button>
          ) : null}
        </section>
      ) : null}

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
