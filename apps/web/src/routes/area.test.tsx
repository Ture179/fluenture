import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import es from '../locales/es.json';
import { renderApp } from '../test/renderApp';

describe('Area screen', () => {
  it('opens from the home screen', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByRole('link', { name: /Tiempos verbales/ }));

    expect(
      await screen.findByRole('heading', { level: 1, name: es.areas['verb-tenses'] }),
    ).toBeInTheDocument();
  });

  it('lists sections in suggested order with their number of lessons', async () => {
    renderApp('/learn/en/verb-tenses');

    const list = await screen.findByRole('list');
    const items = within(list).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      '1For y since1 lección',
      '2Past simple2 lecciones',
    ]);
  });

  it('opens any section, nothing is locked', async () => {
    const user = userEvent.setup();
    renderApp('/learn/en/verb-tenses');

    await user.click(await screen.findByRole('link', { name: /Past simple/ }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Past simple' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: es.section.lessonsHeading })).toBeInTheDocument();
  });

  it('goes back home', async () => {
    const user = userEvent.setup();
    renderApp('/learn/en/verb-tenses');

    await user.click(await screen.findByRole('link', { name: es.area.back }));

    expect(
      await screen.findByRole('heading', { level: 1, name: es.home.title }),
    ).toBeInTheDocument();
  });

  it.each([
    ['an area without content', '/learn/en/expressions'],
    ['an unknown area', '/learn/en/nope'],
    ['an unknown language', '/learn/fr/verb-tenses'],
    ['an unknown section', '/learn/en/verb-tenses/nope'],
  ])('shows not found for %s', async (_case, path) => {
    renderApp(path);

    expect(
      await screen.findByRole('heading', { level: 1, name: es.notFound.title }),
    ).toBeInTheDocument();
  });
});
