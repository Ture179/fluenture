import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import es from '../locales/es.json';
import { renderApp } from '../test/renderApp';

const LESSON_PATH = '/learn/en/verb-tenses/for-since/en.test.for-since';

/** Fake browser speech synthesis with the given voices. Removed after each test (setup.ts). */
function installSpeech(voices: { lang: string; name: string }[]) {
  const speak = vi.fn();
  vi.stubGlobal('speechSynthesis', {
    getVoices: () =>
      voices.map((v) => ({ ...v, default: false, localService: true, voiceURI: v.name })),
    speak,
    cancel: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      text: string;
      lang = '';
      voice: unknown = null;
      rate = 1;
      constructor(text: string) {
        this.text = text;
      }
    },
  );
  return speak;
}

const heading = () => screen.findByRole('heading', { level: 1 });

describe('Lesson intro', () => {
  it('opens from the section screen', async () => {
    const user = userEvent.setup();
    renderApp('/learn/en/verb-tenses/for-since');

    await user.click(await screen.findByRole('link', { name: /Cuánto hace que pasa algo/ }));

    // The section screen has the same title, so wait for the intro's step counter.
    expect(await screen.findByText('1 de 4')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('For y since');
  });

  it('has four pages: idea, for, since and summary', async () => {
    const user = userEvent.setup();
    const { router } = renderApp(LESSON_PATH);

    expect(await heading()).toHaveTextContent('For y since');
    expect(screen.getByText('cuánto dura')).toBeInTheDocument();
    expect(screen.getByText('desde cuándo')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: es.lesson.next }));
    expect(await heading()).toHaveTextContent('for');
    expect(screen.getByText('Palabra 1 de 2')).toBeInTheDocument();
    expect(screen.getByText('2 de 4')).toBeInTheDocument();
    expect(router.state.location.search).toEqual({ page: 2 });

    await user.click(screen.getByRole('link', { name: es.lesson.next }));
    expect(await heading()).toHaveTextContent('since');

    await user.click(screen.getByRole('link', { name: es.lesson.next }));
    expect(await heading()).toHaveTextContent('For y since');
    expect(screen.getByText(es.lesson.summaryEyebrow)).toBeInTheDocument();
    expect(screen.getByRole('table')).toHaveTextContent('¿desde cuándo?');
    expect(screen.queryByRole('link', { name: es.lesson.next })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: es.lesson.practice })).toBeInTheDocument();
  });

  it('shows the dialogue on the idea page, with the items highlighted', async () => {
    renderApp(LESSON_PATH);

    const dialogue = (await screen.findByRole('heading', { name: es.lesson.dialogue }))
      .parentElement;
    if (!dialogue) throw new Error('dialogue not found');
    expect(within(dialogue).getAllByRole('listitem')).toHaveLength(2);
    expect(within(dialogue).getByText('For').tagName).toBe('MARK');
    expect(within(dialogue).getByText('since').tagName).toBe('MARK');
    expect(within(dialogue).getByText('Hace tres años, desde 2021.')).toBeInTheDocument();
  });

  it('shows how an item sounds and reads the word aloud', async () => {
    const user = userEvent.setup();
    const speak = installSpeech([{ lang: 'en-US', name: 'Samantha' }]);
    renderApp(`${LESSON_PATH}?page=3`);

    expect(
      await screen.findByRole('heading', { name: es.lesson.pronunciation }),
    ).toBeInTheDocument();
    expect(screen.getByText('SINS')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Escuchar: since' }));
    expect((speak.mock.calls[0]?.[0] as { text: string }).text).toBe('since');
  });

  it('shows every section of an item page', async () => {
    renderApp(`${LESSON_PATH}?page=3`);

    expect(await heading()).toHaveTextContent('since');
    expect(screen.getByRole('heading', { name: es.lesson.whatItIs })).toBeInTheDocument();
    expect(screen.getByText('Monday')).toBeInTheDocument();
    const examples = screen.getByRole('list', { name: es.lesson.examples });
    expect(within(examples).getAllByRole('listitem')).toHaveLength(2);
    expect(within(examples).getAllByText('since')[0]?.tagName).toBe('MARK');
    expect(screen.getByRole('img', { name: es.lesson.incorrect })).toBeInTheDocument();
    expect(screen.getByText("I've lived here for 2021.")).toBeInTheDocument();
  });

  it('goes back a page, and has no back button on the first page', async () => {
    const user = userEvent.setup();
    renderApp(`${LESSON_PATH}?page=2`);

    expect(await heading()).toHaveTextContent('for');
    await user.click(screen.getByRole('link', { name: es.lesson.back }));

    expect(await heading()).toHaveTextContent('For y since');
    expect(screen.queryByRole('link', { name: es.lesson.back })).not.toBeInTheDocument();
  });

  it('keeps an out-of-range page inside the intro', async () => {
    renderApp(`${LESSON_PATH}?page=99`);
    expect(await screen.findByText('4 de 4')).toBeInTheDocument();
  });

  it('reads an example aloud in the lesson language', async () => {
    const user = userEvent.setup();
    const speak = installSpeech([{ lang: 'en-US', name: 'Samantha' }]);
    renderApp(`${LESSON_PATH}?page=2`);

    await user.click(
      await screen.findByRole('button', { name: "Escuchar: I've lived here for three years." }),
    );

    expect(speak).toHaveBeenCalledTimes(1);
    const utterance = speak.mock.calls[0]?.[0] as { text: string; lang: string };
    expect(utterance.text).toBe("I've lived here for three years.");
    expect(utterance.lang).toBe('en-US');
  });

  it('hides audio when the browser has no voice for the language', async () => {
    installSpeech([{ lang: 'es-AR', name: 'Paulina' }]);
    renderApp(`${LESSON_PATH}?page=2`);

    expect(await heading()).toHaveTextContent('for');
    expect(screen.queryByRole('button', { name: /Escuchar/ })).not.toBeInTheDocument();
  });

  it('hides audio when the browser has no speech synthesis at all', async () => {
    renderApp(`${LESSON_PATH}?page=2`);

    expect(await heading()).toHaveTextContent('for');
    expect(screen.queryByRole('button', { name: /Escuchar/ })).not.toBeInTheDocument();
  });

  it('moves focus to the title on each page, for screen readers', async () => {
    const user = userEvent.setup();
    renderApp(LESSON_PATH);

    await heading();
    await user.click(screen.getByRole('link', { name: es.lesson.next }));

    expect(await heading()).toHaveFocus();
  });

  it('works with the keyboard: close, next and practice are reachable', async () => {
    const user = userEvent.setup();
    renderApp(`${LESSON_PATH}?page=4`);

    await heading();
    const reached: string[] = [];
    for (let i = 0; i < 4; i += 1) {
      await user.tab();
      const name =
        document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent;
      if (name) reached.push(name);
    }
    expect(reached).toEqual(
      expect.arrayContaining([es.lesson.close, es.lesson.back, es.lesson.practice]),
    );
  });

  it('closes back to the section', async () => {
    const user = userEvent.setup();
    renderApp(LESSON_PATH);

    await user.click(await screen.findByRole('link', { name: es.lesson.close }));
    expect(
      await screen.findByRole('heading', { name: es.section.lessonsHeading }),
    ).toBeInTheDocument();
  });

  it('leads to practice at the end', async () => {
    const user = userEvent.setup();
    renderApp(`${LESSON_PATH}?page=4`);

    await user.click(await screen.findByRole('link', { name: es.lesson.practice }));
    expect(await screen.findByRole('heading', { name: es.practice.title })).toBeInTheDocument();
  });

  it('shows not found for a lesson of another section', async () => {
    renderApp('/learn/en/verb-tenses/past-simple/en.test.for-since');
    expect(await screen.findByRole('heading', { name: es.notFound.title })).toBeInTheDocument();
  });
});
