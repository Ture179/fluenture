import { Link, useNavigate, useRouteContext } from '@tanstack/react-router';
import { useId, useState, type ReactNode, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { ApiError } from './http';

const INPUT =
  'h-13 rounded-2xl border-2 border-border bg-surface px-4 text-base font-semibold text-text focus:border-nav-active focus:outline-none';

function Screen({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col gap-6 bg-bg px-5 pt-4 pb-8 text-text">
      <Link
        to="/login"
        aria-label={t('common.back')}
        className="-ml-2.5 flex size-11 items-center justify-center rounded-full text-text"
      >
        <Icon name="back" strokeWidth={2.6} />
      </Link>
      <h1 className="m-0 text-[28px] leading-8 font-black tracking-tight">{title}</h1>
      {children}
    </div>
  );
}

function useErrorText() {
  const { t } = useTranslation();
  return (error: unknown) => {
    const code = error instanceof ApiError ? error.code : 'unknown';
    if (code === 'offline') return t('myData.offline');
    if (code === 'too_many_requests') return t('auth.errors.tooMany');
    if (code === 'invalid_link') return t('auth.reset.invalidLink');
    if (code === 'invalid_input') return t('auth.errors.passwordLength');
    return t('auth.errors.unknown');
  };
}

export function ForgotPasswordForm() {
  const { t } = useTranslation();
  const { auth } = useRouteContext({ from: '__root__' });
  const id = useId();
  const errorText = useErrorText();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const onSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(t('auth.errors.emailInvalid'));
      return;
    }
    setSending(true);
    setError(null);
    try {
      await auth.requestPasswordReset(email);
      setSent(true);
    } catch (caught) {
      setError(errorText(caught));
    }
    setSending(false);
  };

  return (
    <Screen title={t('auth.forgot.title')}>
      {sent ? (
        <p role="status" className="m-0 rounded-2xl bg-subtle px-4 py-3 text-[15px] font-bold">
          {t('auth.forgot.sent')}
        </p>
      ) : (
        <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-5">
          <p className="m-0 text-[15px] text-muted">{t('auth.forgot.text')}</p>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-email`} className="text-sm font-extrabold">
              {t('auth.email')}
            </label>
            <input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
              }}
              className={INPUT}
            />
          </div>
          {error ? (
            <p role="alert" className="m-0 text-sm font-bold text-incorrect">
              {error}
            </p>
          ) : null}
          <Button type="submit" fullWidth disabled={sending}>
            {t('auth.forgot.submit')}
          </Button>
        </form>
      )}
    </Screen>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const { t } = useTranslation();
  const { auth, sync } = useRouteContext({ from: '__root__' });
  const navigate = useNavigate();
  const id = useId();
  const errorText = useErrorText();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const onSubmit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 10 || password.length > 128) {
      setError(t('auth.errors.passwordLength'));
      return;
    }
    setSending(true);
    setError(null);
    try {
      await auth.resetPassword(token, password);
      void sync.run();
      await navigate({ to: '/' });
    } catch (caught) {
      setError(errorText(caught));
      setSending(false);
    }
  };

  if (token === '') {
    return (
      <Screen title={t('auth.reset.title')}>
        <p role="alert" className="m-0 text-[15px] font-bold text-incorrect">
          {t('auth.reset.invalidLink')}
        </p>
      </Screen>
    );
  }

  return (
    <Screen title={t('auth.reset.title')}>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-password`} className="text-sm font-extrabold">
            {t('auth.reset.newPassword')}
          </label>
          <input
            id={`${id}-password`}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
            }}
            aria-describedby={`${id}-hint`}
            className={INPUT}
          />
          <p id={`${id}-hint`} className="m-0 text-sm text-muted">
            {t('auth.passwordHint')}
          </p>
        </div>
        {error ? (
          <div role="alert" className="flex flex-col gap-1 text-sm font-bold text-incorrect">
            <p className="m-0">{error}</p>
            {error === t('auth.reset.invalidLink') ? (
              <Link to="/forgot-password" className="font-extrabold text-nav-active no-underline">
                {t('auth.reset.askAgain')}
              </Link>
            ) : null}
          </div>
        ) : null}
        <Button type="submit" fullWidth disabled={sending}>
          {t('auth.reset.submit')}
        </Button>
      </form>
    </Screen>
  );
}
