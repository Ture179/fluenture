import type { DialogueLine } from '@fluenture/content-schema';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '../components/Icon';
import { splitHighlights } from './highlight';
import { SectionLabel } from './SectionLabel';

interface DialogueProps {
  lines: readonly DialogueLine[];
  lang: string;
  highlightClass: string;
  onListen?: ((text: string) => void) | undefined;
}

/** Mini dialogue on the idea page: the lesson's items together, in context (ADR 0007). */
export function Dialogue({ lines, lang, highlightClass, onListen }: DialogueProps) {
  const { t } = useTranslation();
  const id = useId();
  const speakers = [...new Set(lines.map((line) => line.speaker))];

  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <SectionLabel id={id}>{t('lesson.dialogue')}</SectionLabel>
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {lines.map((line, index) => {
          const second = speakers.indexOf(line.speaker) % 2 === 1;
          return (
            <li
              // Lines are a fixed script; their position is their identity.
              key={index}
              className={`flex items-start gap-2 ${second ? 'flex-row-reverse' : ''}`}
            >
              <span
                aria-hidden="true"
                className="mt-1 flex size-7 flex-none items-center justify-center rounded-full bg-subtle text-xs font-black text-muted"
              >
                {line.speaker.slice(0, 1)}
              </span>
              <div
                className={`flex min-w-0 max-w-[85%] flex-col gap-0.5 rounded-[18px] px-3.5 py-2.5 ${second ? 'rounded-tr-md bg-subtle' : 'rounded-tl-md border-2 border-border bg-surface'}`}
              >
                <span className="sr-only">{line.speaker}: </span>
                <span lang={lang} className="text-[15px] leading-[21px] font-extrabold">
                  {splitHighlights(line.text, line.highlights ?? []).map((segment, segmentIndex) =>
                    segment.highlighted ? (
                      <mark key={segmentIndex} className={`rounded-md px-1 ${highlightClass}`}>
                        {segment.text}
                      </mark>
                    ) : (
                      <span key={segmentIndex}>{segment.text}</span>
                    ),
                  )}
                </span>
                <span className="text-[13px] leading-[18px] text-muted">{line.translation}</span>
              </div>
              {onListen ? (
                <button
                  type="button"
                  aria-label={t('lesson.listen', { text: line.text })}
                  onClick={() => {
                    onListen(line.text);
                  }}
                  className="mt-1 flex size-9 flex-none cursor-pointer items-center justify-center rounded-full text-nav-active"
                >
                  <Icon name="audio" size={18} />
                </button>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
