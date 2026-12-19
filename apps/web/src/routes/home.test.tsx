import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import es from '../locales/es.json';
import type { AnswerRecord } from '../practice/practiceState';
import { createMemoryEventStore } from '../storage/eventStore';
import { testCatalog, testLessons, testSituations } from '../test/catalogFixture';
import { renderApp } from '../test/renderApp';

const DAY = 86_400_000;

function answeredDaysAgo(daysAgo: number): AnswerRecord {
  return {
    lessonId: 'en.test.for-since',
    language: 'en',
    exerciseId: 'en.test.for-since.ex-01',
    exerciseType: 'multiple-choice',
    phase: 'recognize',
    itemIds: ['en.test.for'],
    response: 'for',
    correct: true,
    nearMiss: false,
    answeredAt: Date.now() - daysAgo * DAY,
    responseTimeMs: 1000,
  };
}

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

  it('shows the streak, alive today when yesterday counted', async () => {
    const events = createMemoryEventStore();
    for (const daysAgo of [1, 2]) await events.append(answeredDaysAgo(daysAgo));
    renderApp('/', testCatalog, testLessons, testSituations, events);

    expect(await screen.findByRole('img', { name: 'Racha: 2 días seguidos' })).toBeInTheDocument();
  });
});
