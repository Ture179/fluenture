import { useTranslation } from 'react-i18next';

import { Icon } from './Icon';

/** Days in a row with at least one answer, as a small pill. */
export function StreakChip({ days }: { days: number }) {
  const { t } = useTranslation();
  return (
    <span
      role="img"
      aria-label={t('streak.label', { count: days })}
      className="flex h-9 flex-none items-center gap-1.5 rounded-full bg-streak px-3 text-[15px] font-black text-streak-text"
    >
      <Icon name="streak" />
      <span aria-hidden="true">{days}</span>
    </span>
  );
}
