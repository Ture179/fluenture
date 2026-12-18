import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { App } from './App';
import es from './locales/es.json';

describe('App', () => {
  it('renders the home title and tagline from the Spanish catalog', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: es.home.title })).toBeInTheDocument();
    expect(screen.getByText(es.home.tagline)).toBeInTheDocument();
  });
});
