import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import es from '../locales/es.json';
import { renderApp } from '../test/renderApp';
import { announceUpdate, resetUpdatesForTests } from './updates';

afterEach(() => {
  act(() => {
    resetUpdatesForTests();
  });
});

describe('Update banner', () => {
  it('is hidden while there is no new version', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1, name: es.home.title });
    expect(screen.queryByRole('button', { name: es.update.apply })).toBeNull();
  });

  it('offers the new version and applies it only when asked', async () => {
    const user = userEvent.setup();
    const apply = vi.fn(() => Promise.resolve());
    renderApp('/');
    await screen.findByRole('heading', { level: 1, name: es.home.title });

    act(() => {
      announceUpdate(apply);
    });
    expect(screen.getByText(es.update.ready)).toBeInTheDocument();
    expect(apply).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: es.update.apply }));
    expect(apply).toHaveBeenCalledOnce();
  });

  it('waits until the practice session is over', async () => {
    renderApp('/learn/en/verb-tenses/for-since/en.test.for-since/practice');
    await screen.findByRole('button', { name: es.practice.check });

    act(() => {
      announceUpdate(() => Promise.resolve());
    });
    expect(screen.queryByText(es.update.ready)).toBeNull();
  });
});
