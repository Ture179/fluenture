import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import es from '../locales/es.json';
import type { AnswerRecord } from '../practice/practiceState';
import { createMemoryEventStore } from '../storage/eventStore';
import { testCatalog, testLessons, testSituations } from '../test/catalogFixture';
import { renderApp } from '../test/renderApp';

const DAY = 86_400_000;

function answered(
  itemId: string,
  exerciseId: string,
  correct: boolean,
  daysAgo: number,
): AnswerRecord {
  return {
    lessonId: 'some-lesson',
    language: 'en',
    exerciseId,
    exerciseType: 'multiple-choice',
    phase: 'use',
    itemIds: [itemId],
    response: 'x',
    correct,
    nearMiss: false,
    answeredAt: Date.now() - daysAgo * DAY,
    responseTimeMs: 1000,
  };
}

async function withEvents(records: AnswerRecord[], path = '/review') {
  const events = createMemoryEventStore();
  for (const record of records) await events.append(record);
  return renderApp(path, testCatalog, testLessons, testSituations, events);
}

describe('Review tab', () => {
  it('explains what it is before any practice', async () => {
    await withEvents([]);
    expect(await screen.findByText(es.review.noHistory)).toBeInTheDocument();
  });

  it('shows how many items are due today and the mastery counts', async () => {
    await withEvents([
      answered('en.test.went', 'en.test.past-simple.ex-01', false, 1),
      answered('en.test.for', 'en.test.for-since.ex-01', false, 1),
      answered('en.test.since', 'en.test.for-since.ex-02', true, 0),
    ]);

    expect(await screen.findByText('Tenés 2 palabras para repasar hoy')).toBeInTheDocument();
    const stats = screen.getByRole('heading', { name: es.review.statsHeading }).parentElement;
    if (!stats) throw new Error('stats not found');
    expect(within(stats).getByText(es.review.learning).previousSibling).toHaveTextContent('3');
  });

  it('tells when the next review is if nothing is due', async () => {
    await withEvents([answered('en.test.for', 'en.test.for-since.ex-01', true, 0)]);
    expect(await screen.findByText(es.review.nothingTitle)).toBeInTheDocument();
    expect(screen.getByText(/Tu próximo repaso es el/)).toBeInTheDocument();
  });

  it('runs a review session with one exercise per due item and saves the answers', async () => {
    const user = userEvent.setup();
    const { events } = await withEvents([
      answered('en.test.went', 'en.test.past-simple.ex-01', false, 1),
      answered('en.test.for', 'en.test.for-since.ex-01', false, 2),
    ]);

    await user.click(await screen.findByRole('link', { name: es.review.start }));
    expect(await screen.findByText('1/2')).toBeInTheDocument();
    expect(screen.getByText(es.practice.review)).toBeInTheDocument();

    for (let i = 0; i < 2; i += 1) {
      await screen.findByRole('button', { name: es.practice.check });
      const group = screen.queryByRole('group', { name: es.practice.options });
      if (group) {
        const [first] = within(group).getAllByRole('button');
        if (first) await user.click(first);
      } else {
        await user.type(screen.getByRole('textbox', { name: es.practice.yourAnswer }), 'x');
      }
      await user.click(screen.getByRole('button', { name: es.practice.check }));
      await user.click(await screen.findByRole('button', { name: es.practice.continue }));
    }

    expect(await screen.findByRole('link', { name: es.review.back })).toBeInTheDocument();
    const saved = (await events.all()).filter((event) => event.lessonId === 'review');
    expect(saved.map((event) => event.itemIds[0]).sort()).toEqual(['en.test.for', 'en.test.went']);
  });
});
