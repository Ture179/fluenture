import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import es from '../locales/es.json';
import type { AnswerRecord } from '../practice/practiceState';
import { createMemoryEventStore } from '../storage/eventStore';
import { testCatalog, testLessons, testSituations } from '../test/catalogFixture';
import { renderApp } from '../test/renderApp';

const DAY = 86_400_000;

function wrong(response: string, daysAgo: number): AnswerRecord {
  return {
    lessonId: 'en.test.for-since',
    language: 'en',
    exerciseId: 'en.test.for-since.ex-01',
    exerciseType: 'multiple-choice',
    phase: 'recognize',
    itemIds: ['en.test.for'],
    response,
    correct: false,
    nearMiss: false,
    answeredAt: Date.now() - daysAgo * DAY,
    responseTimeMs: 1000,
  };
}

async function renderWith(records: AnswerRecord[]) {
  const events = createMemoryEventStore();
  for (const record of records) await events.append(record);
  return renderApp('/progress', testCatalog, testLessons, testSituations, events);
}

describe('Error log in the Progress tab', () => {
  it('says there are no errors before any mistake', async () => {
    await renderWith([]);
    expect(await screen.findByText(es.progress.noErrors)).toBeInTheDocument();
  });

  it('shows recurring confusions with their count and a link to practice them', async () => {
    await renderWith([wrong('since', 1), wrong('since', 2), wrong('since', 3), wrong('during', 1)]);

    const errors = await screen.findByRole('region', { name: es.progress.errorsHeading });
    const list = within(errors).getByRole('list');
    const rows = within(list).getAllByRole('listitem');
    const [first] = rows;
    if (!first) throw new Error('no rows');
    expect(first).toHaveTextContent('Elegiste «since» cuando era «for»');
    expect(first).toHaveTextContent('for · 3 veces');
    expect(rows[1]).toHaveTextContent('for · 1 vez');
    expect(within(first).getByRole('link', { name: 'Practicar for' })).toHaveAttribute(
      'href',
      '/learn/en/verb-tenses/for-since/en.test.for-since/practice',
    );
  });

  it('switches between the last 7 and 30 days', async () => {
    const user = userEvent.setup();
    await renderWith([wrong('since', 10)]);

    expect(await screen.findByText(es.progress.noErrors)).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: es.progress.range30 }));
    expect(screen.getByText('Elegiste «since» cuando era «for»')).toBeInTheDocument();
  });
});

describe('Streak in the Progress tab', () => {
  it('shows a broken streak as 0 and keeps the best one', async () => {
    await renderWith([wrong('since', 7), wrong('since', 6), wrong('since', 5), wrong('since', 3)]);

    expect(await screen.findByRole('heading', { name: '0 días seguidos' })).toBeInTheDocument();
    expect(screen.getByText('Tu mejor racha: 3 días')).toBeInTheDocument();
  });

  it('asks to practice today when the streak is still alive', async () => {
    await renderWith([wrong('since', 1)]);

    expect(await screen.findByRole('heading', { name: '1 día seguido' })).toBeInTheDocument();
    expect(screen.getByText(es.streak.keepItUp)).toBeInTheDocument();
  });
});

describe('Progress per area', () => {
  it('shows how many items of each area are mastered, in progress and not started', async () => {
    await renderWith([wrong('since', 1)]);

    const row = (await screen.findByRole('heading', { name: es.areas['verb-tenses'] })).closest(
      'li',
    );
    if (!row) throw new Error('area row not found');
    expect(row).toHaveTextContent('0 de 4 dominadas');
    expect(row).toHaveTextContent('0 conocidas · 1 aprendiendo · 3 sin empezar');
  });
});
