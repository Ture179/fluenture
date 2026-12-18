import { useTranslation } from 'react-i18next';

import { Icon } from '../components/Icon';
import type { ConversationLine } from './situationSession';

interface ConversationProps {
  lines: readonly ConversationLine[];
  lang: string;
  onListen?: ((text: string) => void) | undefined;
}

/** The Situation's conversation so far: the other person on the left, the learner on the right. */
export function Conversation({ lines, lang, onListen }: ConversationProps) {
  const { t } = useTranslation();
  return (
    <ol aria-label={t('situation.conversation')} className="m-0 flex list-none flex-col gap-2 p-0">
      {lines.map((line, index) =>
        line.kind === 'other' ? (
          // The script is fixed: a line's position is its identity.
          <li key={index} className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="mt-1 flex size-7 flex-none items-center justify-center rounded-full bg-subtle text-xs font-black text-muted"
            >
              {line.speaker.slice(0, 1)}
            </span>
            <div className="flex max-w-[85%] min-w-0 flex-col gap-0.5 rounded-[18px] rounded-tl-md border-2 border-border bg-surface px-3.5 py-2.5">
              <span className="sr-only">{line.speaker}: </span>
              <span lang={lang} className="text-[15px] leading-[21px] font-extrabold">
                {line.text}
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
        ) : (
          <li key={index} className="flex justify-end">
            <div className="max-w-[85%] rounded-[18px] rounded-tr-md bg-primary px-3.5 py-2.5 text-white">
              <span className="sr-only">{t('situation.you')}: </span>
              <span lang={lang} className="text-[15px] leading-[21px] font-extrabold">
                {line.text}
              </span>
            </div>
          </li>
        ),
      )}
    </ol>
  );
}
