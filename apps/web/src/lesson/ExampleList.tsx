import type { FocusItem } from '@fluenture/content-schema';
import { useTranslation } from 'react-i18next';

import { Icon } from '../components/Icon';
import { HighlightedText } from './HighlightedText';

interface ExampleListProps {
  examples: FocusItem['examples'];
  lang: string;
  highlightClass: string;
  /** Present only when the browser has a voice for the lesson language. */
  onListen?: ((text: string) => void) | undefined;
}

/** Examples with translation, highlighted keyword and an optional audio button. */
export function ExampleList({ examples, lang, highlightClass, onListen }: ExampleListProps) {
  const { t } = useTranslation();
  return (
    <ul
      aria-label={t('lesson.examples')}
      className="m-0 list-none overflow-hidden rounded-[20px] border-2 border-b-4 border-border bg-surface p-0"
    >
      {examples.map((example, index) => (
        <li
          key={example.text}
          className={`flex items-center gap-2.5 py-3 pr-3 pl-4 ${index > 0 ? 'border-t-2 border-divider' : ''}`}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span lang={lang} className="text-base leading-[22px] font-extrabold">
              <HighlightedText
                text={example.text}
                highlight={example.highlight}
                className={highlightClass}
              />
            </span>
            <span className="text-sm leading-[19px] text-muted">{example.translation}</span>
          </div>
          {onListen ? (
            <button
              type="button"
              aria-label={t('lesson.listen', { text: example.text })}
              onClick={() => {
                onListen(example.text);
              }}
              className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-[14px] border-2 border-b-4 border-border bg-surface text-nav-active active:border-b-2"
            >
              <Icon name="audio" size={20} />
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
