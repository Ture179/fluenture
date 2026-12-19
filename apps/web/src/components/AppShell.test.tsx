import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import es from '../locales/es.json';
import { renderApp } from '../test/renderApp';

describe('App shell navigation', () => {
  it('shows the five sections with the current one marked', async () => {
    renderApp('/');

    const nav = await screen.findByRole('navigation', { name: es.nav.label });
    const links = Array.from(nav.querySelectorAll('a')).map((a) => a.textContent);
    expect(links).toEqual([
      es.nav.home,
      es.nav.review,
      es.nav.notes,
      es.nav.progress,
      es.nav.profile,
    ]);
    expect(screen.getByRole('link', { name: es.nav.home })).toHaveAttribute('aria-current', 'page');
  });

  it('moves between sections from the bottom navigation', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByRole('link', { name: es.nav.profile }));

    expect(
      await screen.findByRole('heading', { level: 1, name: es.profile.title }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: es.nav.profile })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: es.nav.home })).not.toHaveAttribute('aria-current');
  });

  it('shows a way back home for unknown paths', async () => {
    renderApp('/does-not-exist');

    expect(
      await screen.findByRole('heading', { level: 1, name: es.notFound.title }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: es.notFound.back })).toHaveAttribute('href', '/');
  });
});
