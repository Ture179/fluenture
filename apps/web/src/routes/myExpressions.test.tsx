import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import es from '../locales/es.json';
import type { AnswerRecord } from '../practice/practiceState';
import { createMemoryEventStore } from '../storage/eventStore';
import { testCatalog, testLessons, testSituations } from '../test/catalogFixture';
import { renderApp } from '../test/renderApp';

function answered(itemId: string, exerciseId: string, lessonId: string): AnswerRecord {
  return {
    lessonId,
    language: 'en',
    exerciseId,
    exerciseType: 'multiple-choice',
    phase: 'recognize',
    itemIds: [itemId],
    response: 'x',
    correct: true,
    nearMiss: false,
    answeredAt: Date.now(),
    responseTimeMs: 1000,
  };
}

async function renderWith(path: string, records: AnswerRecord[]) {
  const events = createMemoryEventStore();
  for (const record of records) await events.append(record);
  return renderApp(path, testCatalog, testLessons, testSituations, events);
}

const practiced = [
  answered('en.test.for', 'en.test.for-since.ex-01', 'en.test.for-since'),
  answered('en.test.went', 'en.test.past-simple.ex-01', 'en.test.past-simple'),
];

describe('My expressions', () => {
  it('explains how it fills up before any practice', async () => {
    await renderWith('/notes/expressions', []);
    expect(await screen.findByText(es.expressions.empty)).toBeInTheDocument();
  });

  it('saves practiced expressions automatically, with meaning, section and mastery', async () => {
    await renderWith('/notes/expressions', practiced);

    const list = await screen.findByRole('list');
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    const forRow = rows.find((row) => row.textContent.startsWith('for'));
    if (!forRow) throw new Error('for not listed');
    expect(forRow).toHaveTextContent('cuánto dura');
    expect(forRow).toHaveTextContent('Tiempos verbales · For y since');
    expect(forRow).toHaveTextContent(es.expressions.mastery.learning);
    expect(within(forRow).getByRole('link')).toHaveAttribute(
      'href',
      '/learn/en/verb-tenses/for-since/en.test.for-since/notes',
    );
  });

  it('filters by the expression or its meaning', async () => {
    const user = userEvent.setup();
    await renderWith('/notes/expressions', practiced);

    await user.type(
      await screen.findByRole('searchbox', { name: es.expressions.searchLabel }),
      'CUANTO',
    );

    expect(screen.getByText('1 expresión')).toBeInTheDocument();
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(1);
  });

  it('is reachable from Apuntes with the number saved', async () => {
    await renderWith('/notes', practiced);

    const link = await screen.findByRole('link', { name: /Mis expresiones/ });
    expect(link).toHaveTextContent('2 guardadas');
    expect(link).toHaveAttribute('href', '/notes/expressions');
  });
});
