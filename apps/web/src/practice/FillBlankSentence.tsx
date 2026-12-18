import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';

import { splitSentence } from './exerciseText';

interface FillBlankSentenceProps {
  sentence: string;
  lang: string;
  /** Typed exercises show an input in the blank; choice ones show the chosen option. */
  typed: boolean;
  value: string;
  disabled: boolean;
  onType: (text: string) => void;
  inputRef?: Ref<HTMLInputElement>;
  answerLength: number;
}

/** A sentence with its blank: a text input when typing, the chosen option when choosing. */
export function FillBlankSentence({
  sentence,
  lang,
  typed,
  value,
  disabled,
  onType,
  inputRef,
  answerLength,
}: FillBlankSentenceProps) {
  const { t } = useTranslation();
  const { before, after } = splitSentence(sentence);
  const width = `${String(Math.max(answerLength, 4) + 2)}ch`;

  return (
    <p lang={lang} className="m-0 text-[26px] leading-[42px] font-black tracking-tight">
      {before}
      {typed ? (
        <input
          ref={inputRef}
          type="text"
          aria-label={t('practice.yourAnswer')}
          value={value}
          disabled={disabled}
          onChange={(event) => {
            onType(event.target.value);
          }}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="done"
          style={{ width }}
          className="mx-1 inline-block rounded-xl border-2 border-b-4 border-border bg-surface px-2 py-0.5 align-baseline text-[22px] font-extrabold text-nav-active focus:border-primary focus:outline-none"
        />
      ) : (
        <span
          style={{ minWidth: width }}
          className="mx-1 inline-block border-b-[3px] border-muted text-center text-nav-active"
        >
          {value || ' '}
        </span>
      )}
      {after}
    </p>
  );
}
