import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import es from '../locales/es.json';
import { renderApp } from '../test/renderApp';
import { systemTheme } from '../test/setup';
import { THEME_STORAGE_KEY } from '../theme/theme';

const root = () => document.documentElement;

describe('Theme', () => {
  it('follows the system dark mode by default', async () => {
    systemTheme.dark = true;
    renderApp('/profile');

    expect(await screen.findByRole('radio', { name: es.profile.theme.system })).toBeChecked();
    expect(root()).toHaveClass('dark');
  });

  it('applies and remembers a manual choice', async () => {
    const user = userEvent.setup();
    systemTheme.dark = true;
    const { unmount } = renderApp('/profile');

    await user.click(await screen.findByRole('radio', { name: es.profile.theme.light }));
    expect(root()).not.toHaveClass('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');

    // Reopening the app keeps the choice.
    unmount();
    renderApp('/profile');
    expect(await screen.findByRole('radio', { name: es.profile.theme.light })).toBeChecked();
    expect(root()).not.toHaveClass('dark');
  });

  it('can go back to following the system', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    renderApp('/profile');

    await user.click(await screen.findByRole('radio', { name: es.profile.theme.system }));
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(root()).not.toHaveClass('dark');
  });
});
