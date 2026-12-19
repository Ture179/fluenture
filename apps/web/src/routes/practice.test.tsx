import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import es from '../locales/es.json';
import { testCatalog, testLessons, testSituations } from '../test/catalogFixture';
import { renderApp } from '../test/renderApp';
import { createMemoryEventStore } from '../storage/eventStore';

const PRACTICE_PATH = '/learn/en/verb-tenses/for-since/en.test.for-since/practice';

const check = () => screen.getByRole('button', { name: es.practice.check });
const options = () => within(screen.getByRole('group', { name: es.practice.options }));
const status = () => screen.findByRole('status');

/** Answers the typed exercise on screen; the two typed ones come in random order. */
async function answerTyped(
  user: ReturnType<typeof userEvent.setup>,
  answers: Record<string, string>,
) {
  const input = await screen.findByRole('textbox', { name: es.practice.yourAnswer });
  const sentence = input.closest('p')?.textContent ?? '';
  const key = Object.keys(answers).find((part) => sentence.includes(part));
  if (!key) throw new Error(`unexpected sentence: ${sentence}`);
  await user.type(input, answers[key] ?? '');
  await user.keyboard('{Enter}');
  return key;
}

describe('Practice', () => {
  it('opens from the end of the lesson intro', async () => {
    const user = userEvent.setup();
    renderApp('/learn/en/verb-tenses/for-since/en.test.for-since?page=4');

    await user.click(await screen.findByRole('link', { name: es.lesson.practice }));

    expect(await screen.findByText('1/4')).toBeInTheDocument();
  });

  it('goes through a whole lesson: right, wrong, typed and near miss', async () => {
    const user = userEvent.setup();
    renderApp(PRACTICE_PATH);

    // 1. Multiple choice (recognize), right.
    expect(await screen.findByText("I've lived here ___ three years.")).toBeInTheDocument();
    expect(check()).toBeDisabled();
    await user.click(options().getByRole('button', { name: 'for' }));
    await user.click(check());
    expect(await status()).toHaveTextContent(es.practice.correct);
    expect(screen.getByText('Three years es un período: va for.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: es.practice.continue }));

    // 2. Fill-blank with options (use), wrong: the correct option is shown.
    expect(await screen.findByText('2/4')).toBeInTheDocument();
    await user.click(options().getByRole('button', { name: 'for' }));
    await user.click(check());
    expect(await status()).toHaveTextContent('Era: since');
    expect(screen.getByText('2021 es un momento: va since.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: es.practice.continue }));

    // 3 and 4. Typed (produce), in random order: curly apostrophe is fine, one-letter typo is "casi".
    const typedAnswers = { 'We ': '’ve lived', "I'm ": 'swaped' };
    const results: Record<string, string> = {};
    for (let i = 0; i < 2; i += 1) {
      const key = await answerTyped(user, typedAnswers);
      results[key] = (await status()).textContent;
      await user.click(screen.getByRole('button', { name: es.practice.continue }));
    }
    expect(results['We ']).toContain(es.practice.correct);
    expect(results["I'm "]).toContain('Casi: se escribe swamped');

    // Summary: 2 of 4 is "Buen comienzo", and the missed items are listed once.
    expect(
      await screen.findByRole('heading', { name: es.practice.summary.start }),
    ).toBeInTheDocument();
    expect(screen.getByText('2 de 4 bien')).toBeInTheDocument();
    const review = screen.getByRole('heading', {
      name: es.practice.summary.toReview,
    }).parentElement;
    if (!review) throw new Error('review section not found');
    expect(
      within(review)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['sincedesde cuándo', 'forcuánto dura']);

    // Repeat starts a new session from the first exercise.
    await user.click(screen.getByRole('button', { name: es.practice.summary.repeat }));
    expect(await screen.findByText('1/4')).toBeInTheDocument();
    expect(check()).toBeDisabled();
  });

  it('says there is nothing to review after a perfect practice', async () => {
    const user = userEvent.setup();
    renderApp(PRACTICE_PATH);

    await user.click(await screen.findByRole('button', { name: 'for' }));
    await user.click(check());
    await user.click(await screen.findByRole('button', { name: es.practice.continue }));
    await user.click(await screen.findByRole('button', { name: 'since' }));
    await user.click(check());
    await user.click(await screen.findByRole('button', { name: es.practice.continue }));
    for (let i = 0; i < 2; i += 1) {
      await answerTyped(user, { 'We ': 'have lived', "I'm ": 'swamped' });
      await user.click(await screen.findByRole('button', { name: es.practice.continue }));
    }

    expect(
      await screen.findByRole('heading', { name: es.practice.summary.excellent }),
    ).toBeInTheDocument();
    expect(screen.getByText(es.practice.summary.nothingToReview)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: es.practice.backToSection })).toHaveAttribute(
      'href',
      '/learn/en/verb-tenses/for-since',
    );
  });

  it('turns off autocorrect and autocapitalize in typed answers', async () => {
    const user = userEvent.setup();
    renderApp(PRACTICE_PATH);

    for (let i = 0; i < 2; i += 1) {
      const first = await screen.findByRole('group', { name: es.practice.options });
      const [firstOption] = within(first).getAllByRole('button');
      if (!firstOption) throw new Error('no options');
      await user.click(firstOption);
      await user.click(check());
      await user.click(await screen.findByRole('button', { name: es.practice.continue }));
    }

    const input = await screen.findByRole('textbox', { name: es.practice.yourAnswer });
    expect(input).toHaveAttribute('autocorrect', 'off');
    expect(input).toHaveAttribute('autocapitalize', 'none');
    expect(input).toHaveAttribute('spellcheck', 'false');
    expect(input).toHaveFocus();
  });

  it('works with the keyboard only: a number chooses, Enter checks and continues', async () => {
    const user = userEvent.setup();
    renderApp(PRACTICE_PATH);

    await screen.findByText("I've lived here ___ three years.");
    const labels = options()
      .getAllByRole('button')
      .map((button) => button.textContent.slice(1));
    const position = labels.indexOf('for') + 1;

    await user.keyboard(String(position));
    expect(options().getByRole('button', { name: 'for' })).toHaveAttribute('aria-pressed', 'true');

    await user.keyboard('{Enter}');
    expect(await status()).toHaveTextContent(es.practice.correct);
    expect(screen.getByRole('button', { name: es.practice.continue })).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(await screen.findByText('2/4')).toBeInTheDocument();
  });

  it('copies the exercise and opens Claude with "Tengo una duda"', async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    vi.stubGlobal('open', open);
    renderApp(PRACTICE_PATH);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    await screen.findByText("I've lived here ___ three years.");
    await user.click(options().getByRole('button', { name: 'since' }));
    await user.click(check());
    await user.click(await screen.findByRole('button', { name: es.practice.askClaude }));

    const question = writeText.mock.calls[0]?.[0] ?? '';
    expect(question).toContain("Ejercicio: I've lived here ___ three years.");
    expect(question).toContain('Mi respuesta: since');
    expect(question).toContain('Respuesta correcta: for');
    expect(question).toContain('Explicación de la app: Three years es un período: va for.');
    expect(open).toHaveBeenCalledWith(
      `https://claude.ai/new?q=${encodeURIComponent(question)}`,
      '_blank',
      'noopener,noreferrer',
    );
    expect(screen.getByText(es.practice.askClaudeDone)).toBeInTheDocument();
  });

  it('only copies the question when there is no connection', async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    vi.stubGlobal('open', open);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    renderApp(PRACTICE_PATH);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    await screen.findByText("I've lived here ___ three years.");
    await user.click(options().getByRole('button', { name: 'since' }));
    await user.click(check());
    await user.click(await screen.findByRole('button', { name: es.practice.askClaude }));

    expect(writeText).toHaveBeenCalledOnce();
    expect(open).not.toHaveBeenCalled();
    expect(screen.getByText(es.practice.askClaudeOffline)).toBeInTheDocument();
  });

  it('saves every checked answer to the event log', async () => {
    const user = userEvent.setup();
    const { events } = renderApp(PRACTICE_PATH);

    await user.click(await screen.findByRole('button', { name: 'since' }));
    await user.click(check());
    await screen.findByRole('status');

    const saved = await events.all();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      lessonId: 'en.test.for-since',
      language: 'en',
      exerciseId: 'en.test.for-since.ex-01',
      itemIds: ['en.test.for'],
      response: 'since',
      correct: false,
      v: 1,
    });
  });

  it('mixes in a review of an item from another lesson that is due today', async () => {
    const user = userEvent.setup();
    const events = createMemoryEventStore();
    // Answered wrong yesterday: due today.
    await events.append({
      lessonId: 'en.test.past-simple',
      language: 'en',
      exerciseId: 'en.test.past-simple.ex-01',
      exerciseType: 'multiple-choice',
      phase: 'use',
      itemIds: ['en.test.went'],
      response: 'goed',
      correct: false,
      nearMiss: false,
      answeredAt: Date.now() - 86_400_000,
      responseTimeMs: 1000,
    });
    renderApp(PRACTICE_PATH, testCatalog, testLessons, testSituations, events);

    expect(await screen.findByText('1/5')).toBeInTheDocument();
    for (let i = 0; i < 5; i += 1) {
      if (screen.queryByText(es.practice.review)) break;
      const group = screen.queryByRole('group', { name: es.practice.options });
      if (group) {
        const [first] = within(group).getAllByRole('button');
        if (first) await user.click(first);
      } else {
        await user.type(screen.getByRole('textbox', { name: es.practice.yourAnswer }), 'x');
      }
      await user.click(check());
      await user.click(await screen.findByRole('button', { name: es.practice.continue }));
    }
    expect(screen.getByText(es.practice.review)).toBeInTheDocument();
    expect(screen.getByText('Yesterday we ___ to the beach.')).toBeInTheDocument();
  });

  it('closes back to the lesson intro', async () => {
    const user = userEvent.setup();
    renderApp(PRACTICE_PATH);

    await user.click(await screen.findByRole('link', { name: es.practice.close }));
    expect(await screen.findByText('1 de 4')).toBeInTheDocument();
  });
});
