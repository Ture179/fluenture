import { useTranslation } from 'react-i18next';

import { OPTION_KEYS } from './practiceState';

export type OptionState = 'idle' | 'selected' | 'correct' | 'incorrect';

const STYLES: Record<OptionState, { box: string; key: string }> = {
  idle: {
    box: 'border-border border-b-border-strong bg-surface text-text',
    key: 'border-border text-muted',
  },
  selected: {
    box: 'border-primary border-b-primary-strong bg-subtle text-nav-active',
    key: 'border-primary text-nav-active',
  },
  correct: {
    box: 'border-correct-icon border-b-correct-button-strong bg-correct-soft text-correct',
    key: 'border-correct-icon text-correct',
  },
  incorrect: {
    box: 'border-incorrect-icon border-b-incorrect-button-strong bg-incorrect-soft text-incorrect',
    key: 'border-incorrect-icon text-incorrect',
  },
};

interface ChoiceOptionsProps {
  options: readonly string[];
  lang: string;
  stateOf: (option: string) => OptionState;
  disabled: boolean;
  onChoose: (option: string) => void;
}

/** Options with their letter key (A to D), pressable and keyboard friendly. */
export function ChoiceOptions({ options, lang, stateOf, disabled, onChoose }: ChoiceOptionsProps) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t('practice.options')} className="flex flex-col gap-2.5">
      {options.map((option, index) => {
        const state = stateOf(option);
        const style = STYLES[state];
        return (
          <button
            key={option}
            type="button"
            aria-pressed={state === 'selected'}
            disabled={disabled}
            onClick={() => {
              onChoose(option);
            }}
            className={`flex min-h-14 items-center gap-3.5 rounded-button border-2 border-b-4 px-4 py-2 text-left text-lg font-extrabold transition-transform duration-75 enabled:cursor-pointer enabled:active:translate-y-0.5 motion-reduce:transition-none ${style.box}`}
          >
            <span
              aria-hidden="true"
              className={`flex size-7 flex-none items-center justify-center rounded-[9px] border-2 text-[13px] font-black ${style.key}`}
            >
              {OPTION_KEYS[index]}
            </span>
            <span lang={lang}>{option}</span>
          </button>
        );
      })}
    </div>
  );
}
