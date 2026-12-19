import { createFileRoute } from '@tanstack/react-router';

import { ForgotPasswordForm } from '../account/PasswordResetForms';

export const Route = createFileRoute('/forgot-password')({
  component: ForgotPasswordForm,
});
