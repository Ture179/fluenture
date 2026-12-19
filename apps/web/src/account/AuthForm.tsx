import { Link, useNavigate, useRouteContext } from '@tanstack/react-router';
import { useId, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { ApiError } from './http';

type Mode = 'signup' | 'login';
type FieldErrors = Partial<Record<'email' | 'password', string>>;

const PASSWORD_MIN = 10;
const PASSWORD_MAX = 128;

/** Same rules as the API (ADR 0011), checked first so most mistakes need no round trip. */
function validate(email: string, password: string, mode: Mode): FieldErrors {
  const errors: FieldErrors = {};
  const trimmed = email.trim();
  if (trimmed === '') errors.email = 'required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || trimmed.length > 254)
    errors.email = 'invalid';
  if (password === '') errors.password = 'required';
  else if (
    mode === 'signup' &&
    (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)
  ) {
    errors.password = 'length';
  }
  return errors;
}

/** Sign up and log in share one form; only texts and the API call change. */
export function AuthForm({ mode }: { mode: Mode }) {
  const { t } = useTranslation();
  const { auth, sync } = useRouteContext({ from: '__root__' });
  const navigate = useNavigate();
  const id = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const fieldMessage = (field: 'email' | 'password', code: string | undefined) => {
    if (!code) return null;
    if (code === 'required') return t('auth.errors.required');
    if (field === 'email') return t('auth.errors.emailInvalid');
    return code === 'length' ? t('auth.errors.passwordLength') : t('auth.errors.passwordInvalid');
  };

  const onSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = validate(email, password, mode);
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) return;

    setSending(true);
    try {
      await (mode === 'signup' ? auth.register(email, password) : auth.logIn(email, password));
      // Upload what is on this device and bring what the account has elsewhere.
      void sync.run();
      await navigate({ to: '/' });
    } catch (error) {
      const code = error instanceof ApiError ? error.code : 'unknown';
      if (code === 'invalid_input' && error instanceof ApiError) {
        setFieldErrors({
          ...(error.fields.email ? { email: error.fields.email } : {}),
          ...(error.fields.password ? { password: error.fields.password } : {}),
        });
      } else {
        const messages: Partial<Record<string, string>> = {
          offline: t('auth.errors.offline'),
          invalid_credentials: t('auth.errors.invalidCredentials'),
          email_taken: t('auth.errors.emailTaken'),
          too_many_requests: t('auth.errors.tooMany'),
        };
        setFormError(messages[code] ?? t('auth.errors.unknown'));
      }
      setSending(false);
    }
  };

  const emailError = fieldMessage('email', fieldErrors.email);
  const passwordError = fieldMessage('password', fieldErrors.password);
  const inputClass = (invalid: boolean) =>
    `h-13 rounded-2xl border-2 bg-surface px-4 text-base font-semibold text-text focus:outline-none ${invalid ? 'border-incorrect-icon' : 'border-border focus:border-nav-active'}`;

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 bg-bg px-5 pt-4 pb-8 text-text">
      <Link
        to="/welcome"
        aria-label={t('common.back')}
        className="-ml-2.5 flex size-11 items-center justify-center rounded-full text-text"
      >
        <Icon name="back" strokeWidth={2.6} />
      </Link>
      <h1 className="m-0 text-[28px] leading-8 font-black tracking-tight">
        {t(`auth.${mode}.title`)}
      </h1>

      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-email`} className="text-sm font-extrabold">
            {t('auth.email')}
          </label>
          <input
            id={`${id}-email`}
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
            }}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? `${id}-email-error` : undefined}
            className={inputClass(Boolean(emailError))}
          />
          {emailError ? (
            <p id={`${id}-email-error`} className="m-0 text-sm font-bold text-incorrect">
              {emailError}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-password`} className="text-sm font-extrabold">
            {t('auth.password')}
          </label>
          <input
            id={`${id}-password`}
            type="password"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
            }}
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={`${id}-password-hint`}
            className={inputClass(Boolean(passwordError))}
          />
          <p
            id={`${id}-password-hint`}
            className={`m-0 text-sm ${passwordError ? 'font-bold text-incorrect' : 'text-muted'}`}
          >
            {passwordError ?? (mode === 'signup' ? t('auth.passwordHint') : '')}
          </p>
        </div>

        {mode === 'login' ? (
          <Link
            to="/forgot-password"
            className="-mt-2 w-fit text-sm font-extrabold text-nav-active no-underline"
          >
            {t('auth.forgot.link')}
          </Link>
        ) : null}

        {formError ? (
          <p
            role="alert"
            className="m-0 rounded-2xl bg-incorrect-soft px-4 py-3 text-[15px] font-bold text-incorrect"
          >
            {formError}
          </p>
        ) : null}

        <Button type="submit" fullWidth disabled={sending}>
          {t(`auth.${mode}.submit`)}
        </Button>
      </form>

      <p className="m-0 text-center text-[15px] text-muted">
        {t(`auth.${mode}.switchQuestion`)}{' '}
        <Link
          to={mode === 'signup' ? '/login' : '/signup'}
          className="font-extrabold text-nav-active no-underline"
        >
          {t(`auth.${mode}.switchAction`)}
        </Link>
      </p>
    </div>
  );
}
