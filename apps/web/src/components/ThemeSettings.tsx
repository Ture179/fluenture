import { useTranslation } from 'react-i18next';

import { THEME_PREFERENCES } from '../theme/theme';
import { useThemeContext } from '../theme/useThemeContext';

/** Light, dark or follow the system. A real radio group, so it works with keyboard and screen readers. */
export function ThemeSettings() {
  const { t } = useTranslation();
  const { preference, setPreference } = useThemeContext();

  return (
    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-2 text-xs font-black tracking-wider text-muted uppercase">
        {t('profile.theme.legend')}
      </legend>
      <div className="grid grid-cols-3 gap-2">
        {THEME_PREFERENCES.map((option) => (
          <label
            key={option}
            className="flex h-12 cursor-pointer items-center justify-center rounded-button border-2 border-b-4 border-border bg-surface text-[15px] font-extrabold has-checked:border-primary has-checked:bg-subtle has-checked:text-nav-active has-focus-visible:outline-3 has-focus-visible:outline-nav-active"
          >
            <input
              type="radio"
              name="theme"
              value={option}
              checked={preference === option}
              onChange={() => {
                setPreference(option);
              }}
              className="sr-only"
            />
            {t(`profile.theme.${option}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
