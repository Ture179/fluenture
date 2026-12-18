import { createFileRoute, Outlet } from '@tanstack/react-router';

import { AppShell } from '../components/AppShell';

/** Pathless layout: the screens reachable from the bottom navigation. */
export const Route = createFileRoute('/_tabs')({
  component: TabsLayout,
});

function TabsLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
