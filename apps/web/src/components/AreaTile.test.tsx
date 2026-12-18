import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AreaTileLink, AreaTileSoon } from './AreaTile';

function renderInRouter(ui: React.ReactNode) {
  const router = createRouter({
    routeTree: createRootRoute({ component: () => ui }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  render(<RouterProvider router={router} />);
}

describe('AreaTileLink', () => {
  it('is a link named after the area, with its section count', async () => {
    renderInRouter(
      <AreaTileLink to="/" area="verb-tenses" name="Tiempos verbales" meta="3 secciones" />,
    );

    const link = await screen.findByRole('link', { name: /Tiempos verbales/ });
    expect(link).toHaveAttribute('href', '/');
    expect(link).toHaveTextContent('3 secciones');
  });
});

describe('AreaTileSoon', () => {
  it('shows the area as coming soon and cannot be opened', () => {
    render(<AreaTileSoon area="reading" name="Lectura" soonLabel="Próximamente" />);

    expect(screen.getByText('Lectura')).toBeInTheDocument();
    expect(screen.getByText('Próximamente')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
