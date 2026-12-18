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

describe('Situation conversation', () => {
  const PATH = '/learn/en/verb-tenses/for-since/situation';
  const conversation = () => within(screen.getByRole('list', { name: es.situation.conversation }));

  it('plays the whole conversation and ends with the summary', async () => {
    const user = userEvent.setup();
    renderApp(PATH);

    // Turn 1: the other person speaks first.
    expect(await screen.findByText('How long have you lived here?')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'For three years.' }));
    await user.click(screen.getByRole('button', { name: es.practice.check }));
    expect(await screen.findByRole('status')).toHaveTextContent(es.practice.correct);
    await user.click(screen.getByRole('button', { name: es.practice.continue }));

    // Turn 2: the learner's answer is now part of the conversation, and the next line follows.
    expect(await screen.findByText('2/2')).toBeInTheDocument();
    expect(
      conversation()
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      'SSam: How long have you lived here?¿Hace cuánto que vivís acá?',
      `${es.situation.you}: For three years.`,
      'SSam: Nice! Since when exactly?¡Qué bueno! ¿Desde cuándo exactamente?',
    ]);
    await user.type(screen.getByRole('textbox', { name: es.practice.yourAnswer }), 'since');
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('status')).toHaveTextContent(es.practice.correct);
    await user.click(screen.getByRole('button', { name: es.practice.continue }));

    // Summary.
    expect(
      await screen.findByRole('heading', { name: es.practice.summary.excellent }),
    ).toBeInTheDocument();
    expect(screen.getByText('2 de 2 bien')).toBeInTheDocument();

    // Repeat starts over.
    await user.click(screen.getByRole('button', { name: es.practice.summary.repeat }));
    expect(await screen.findByText('1/2')).toBeInTheDocument();
  });

  it('shows the expected answer as the learner line after a wrong answer', async () => {
    const user = userEvent.setup();
    renderApp(PATH);

    await user.click(await screen.findByRole('button', { name: 'Since three years.' }));
    await user.click(screen.getByRole('button', { name: es.practice.check }));
    expect(await screen.findByRole('status')).toHaveTextContent('Era: For three years.');
    await user.click(screen.getByRole('button', { name: es.practice.continue }));

    expect(await screen.findByText('2/2')).toBeInTheDocument();
    expect(conversation().getByText('For three years.')).toBeInTheDocument();
    expect(conversation().queryByText('Since three years.')).not.toBeInTheDocument();
  });

  it('lists missed items of the section in the summary', async () => {
    const user = userEvent.setup();
    renderApp(PATH);

    await user.click(await screen.findByRole('button', { name: 'During three years.' }));
    await user.click(screen.getByRole('button', { name: es.practice.check }));
    await user.click(await screen.findByRole('button', { name: es.practice.continue }));
    await user.type(await screen.findByRole('textbox', { name: es.practice.yourAnswer }), 'for');
    await user.keyboard('{Enter}');
    await user.click(await screen.findByRole('button', { name: es.practice.continue }));

    expect(
      await screen.findByRole('heading', { name: es.practice.summary.start }),
    ).toBeInTheDocument();
    const review = screen.getByRole('heading', {
      name: es.practice.summary.toReview,
    }).parentElement;
    if (!review) throw new Error('review section not found');
    expect(
      within(review)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['forcuánto dura', 'sincedesde cuándo']);
  });

  it('saves turns to the event log with the Situation as lesson', async () => {
    const user = userEvent.setup();
    const { events } = renderApp(PATH);

    await user.click(await screen.findByRole('button', { name: 'For three years.' }));
    await user.click(screen.getByRole('button', { name: es.practice.check }));
    await screen.findByRole('status');

    expect(await events.all()).toEqual([
      expect.objectContaining({
        lessonId: 'en.test.situation',
        exerciseId: 'en.test.situation.turn-01',
        correct: true,
      }),
    ]);
  });

  it('closes back to the section', async () => {
    const user = userEvent.setup();
    renderApp(PATH);

    await user.click(await screen.findByRole('link', { name: es.situation.close }));
    expect(
      await screen.findByRole('heading', { name: es.section.lessonsHeading }),
    ).toBeInTheDocument();
  });
});
