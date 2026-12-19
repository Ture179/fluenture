import { createFileRoute } from '@tanstack/react-router';

import { ResetPasswordForm } from '../account/PasswordResetForms';

/** Opened from the emailed link: /reset-password?token=... */
export const Route = createFileRoute('/reset-password')({
  validateSearch: (search: Record<string, unknown>): { token?: string } =>
    typeof search.token === 'string' && search.token.length <= 100 ? { token: search.token } : {},
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { token } = Route.useSearch();
  return <ResetPasswordForm token={token ?? ''} />;
}
