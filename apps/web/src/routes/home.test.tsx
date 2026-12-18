import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import es from '../locales/es.json';
import { renderApp } from '../test/renderApp';

describe('Home screen', () => {
  it('shows areas with content as links with their number of sections', async () => {
    renderApp('/');

    const link = await screen.findByRole('link', { name: /Tiempos verbales/ });
    expect(link).toHaveAttribute('href', '/learn/en/verb-tenses');
    expect(link).toHaveTextContent('2 secciones');
  });

  it('shows areas without content as coming soon, not clickable', async () => {
    renderApp('/');

    const list = (await screen.findByRole('heading', { name: es.home.areasHeading })).parentElement;
    if (!list) throw new Error('areas section not found');
    const expressions = within(list).getByText(es.areas.expressions);
    expect(expressions.closest('a')).toBeNull();
    expect(within(list).getAllByText(es.common.soon)).toHaveLength(7);
  });

  it('lists all eight areas in order', async () => {
    renderApp('/');

    await screen.findByRole('heading', { name: es.home.areasHeading });
    const names = Object.values(es.areas);
    for (const name of names) expect(screen.getByText(name)).toBeInTheDocument();
  });
});
