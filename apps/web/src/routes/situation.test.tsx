import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import es from '../locales/es.json';
import { renderApp } from '../test/renderApp';

describe('Situation in the section screen', () => {
  it('is listed last, after the lessons', async () => {
    renderApp('/learn/en/verb-tenses/for-since');

    const list = await screen.findByRole('list');
    const items = within(list).getAllByRole('listitem');
    expect(items.at(-1)).toHaveTextContent(`${es.section.situationLabel}Situación: en el bar`);
    expect(items[0]).toHaveTextContent('Cuánto hace que pasa algo');
  });

  it('opens with its scene', async () => {
    const user = userEvent.setup();
    renderApp('/learn/en/verb-tenses/for-since');

    await user.click(await screen.findByRole('link', { name: /Situación: en el bar/ }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Situación: en el bar' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Charlás con Sam sobre cuánto hace que vivís en la ciudad.'),
    ).toBeInTheDocument();
  });

  it('shows not found for a section without a Situation', async () => {
    renderApp('/learn/en/verb-tenses/past-simple/situation');
    expect(await screen.findByRole('heading', { name: es.notFound.title })).toBeInTheDocument();
  });
});
