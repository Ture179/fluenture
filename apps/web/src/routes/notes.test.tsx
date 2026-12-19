import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import es from '../locales/es.json';
import { testLesson } from '../test/lessonFixture';
import { renderApp } from '../test/renderApp';

const NOTES_PATH = '/learn/en/verb-tenses/for-since/en.test.for-since/notes';

describe('Apuntes tab', () => {
  it('lists the lessons of each area with content, by section', async () => {
    renderApp('/notes');

    const area = await screen.findByRole('region', { name: es.areas['verb-tenses'] });
    expect(within(area).getByText('For y since')).toBeInTheDocument();
    expect(
      within(area).getByRole('link', { name: `Apuntes de ${testLesson.title}` }),
    ).toHaveAttribute('href', NOTES_PATH);
    expect(screen.queryByRole('region', { name: es.areas.expressions })).toBeNull();
  });

  it('opens the notes of a lesson', async () => {
    const user = userEvent.setup();
    renderApp('/notes');

    await user.click(await screen.findByRole('link', { name: `Apuntes de ${testLesson.title}` }));

    expect(
      await screen.findByRole('heading', { level: 1, name: testLesson.title }),
    ).toBeInTheDocument();
  });
});

describe('Lesson notes', () => {
  it('shows the idea, every item with examples and the summary on one page', async () => {
    renderApp(NOTES_PATH);

    expect(await screen.findByText(testLesson.intro.idea.text)).toBeInTheDocument();
    for (const name of ['for', 'since']) {
      const item = screen.getByRole('region', { name });
      expect(
        within(item).getByRole('heading', { level: 3, name: es.lesson.whatItIs }),
      ).toBeInTheDocument();
      expect(within(item).getAllByRole('listitem').length).toBeGreaterThan(0);
    }
    expect(
      screen.getByRole('heading', { level: 2, name: es.lesson.summaryEyebrow }),
    ).toBeInTheDocument();
    expect(screen.getByText('Los dos van con present perfect.')).toBeInTheDocument();
  });

  it('offers practice at the end and a way back to Apuntes', async () => {
    renderApp(NOTES_PATH);

    expect(await screen.findByRole('link', { name: es.notes.practice })).toHaveAttribute(
      'href',
      '/learn/en/verb-tenses/for-since/en.test.for-since/practice',
    );
    expect(screen.getByRole('link', { name: es.notes.back })).toHaveAttribute('href', '/notes');
  });

  it('is not found for a lesson outside the section', async () => {
    renderApp('/learn/en/verb-tenses/past-simple/en.test.for-since/notes');

    expect(
      await screen.findByRole('heading', { level: 1, name: es.notFound.title }),
    ).toBeInTheDocument();
  });
});
