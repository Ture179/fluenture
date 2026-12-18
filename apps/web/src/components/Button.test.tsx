import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';

describe('Button', () => {
  it('is a real button that works with click and keyboard', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Practicar</Button>);

    const button = screen.getByRole('button', { name: 'Practicar' });
    expect(button).toHaveAttribute('type', 'button');

    await user.click(button);
    button.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('does nothing when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button onClick={onClick} disabled>
        Comprobar
      </Button>,
    );

    await user.click(screen.getByRole('button', { name: 'Comprobar' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});
