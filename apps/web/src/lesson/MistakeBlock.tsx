import type { Mistake } from '@fluenture/content-schema';
import { useTranslation } from 'react-i18next';

import { Icon } from '../components/Icon';
import { SectionLabel } from './SectionLabel';

/** Typical mistake: the wrong sentence struck through, the right one, and why. */
export function MistakeBlock({
  mistake,
  lang,
  id,
}: {
  mistake: Mistake;
  lang: string;
  id: string;
}) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-1.5 px-1">
      <SectionLabel id={id}>{t('lesson.commonMistake')}</SectionLabel>
      <p
        lang={lang}
        className="m-0 flex items-center gap-2.5 text-base leading-[22px] font-extrabold text-incorrect"
      >
        <Icon
          name="wrong"
          size={20}
          strokeWidth={3}
          label={t('lesson.incorrect')}
          className="flex-none text-incorrect-icon"
        />
        <span className="line-through decoration-2">{mistake.wrong}</span>
      </p>
      <p
        lang={lang}
        className="m-0 flex items-center gap-2.5 text-base leading-[22px] font-extrabold text-correct"
      >
        <Icon
          name="check"
          size={20}
          strokeWidth={3}
          label={t('lesson.correct')}
          className="flex-none text-correct-icon"
        />
        <span>{mistake.right}</span>
      </p>
      <p className="m-0 text-sm leading-5 text-muted">{mistake.why}</p>
    </section>
  );
}
