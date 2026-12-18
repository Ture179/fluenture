import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Icon } from './Icon';

describe('Icon', () => {
  it('is hidden from assistive technology by default', () => {
    const { container } = render(<Icon name="home" />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is announced when it has a label', () => {
    render(<Icon name="check" label="Correcto" />);
    expect(screen.getByRole('img', { name: 'Correcto' })).toBeInTheDocument();
  });
});
