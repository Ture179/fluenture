/**
 * Compile-time checks for type-safe navigation (ADR 0004). Never rendered:
 * `pnpm typecheck` fails if a link to an unknown route stops being a type error.
 */
import { Link } from '@tanstack/react-router';

export function TypeSafeLinksCheck() {
  return (
    <>
      <Link to="/profile">ok</Link>
      {/* @ts-expect-error: unknown routes must not compile. */}
      <Link to="/this-route-does-not-exist">broken</Link>
    </>
  );
}
