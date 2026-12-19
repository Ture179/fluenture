import { useNavigate, useRouteContext } from '@tanstack/react-router';
import { useId, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '../components/Button';
import { ApiError } from './http';

/** Privacy (spec section 12): download all my data, or delete my account and data. */
export function MyDataSection() {
  const { t } = useTranslation();
  const { auth, events } = useRouteContext({ from: '__root__' });
  const navigate = useNavigate();
  const id = useId();
  const [message, setMessage] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const errorText = (error: unknown) => {
    const code = error instanceof ApiError ? error.code : 'unknown';
    if (code === 'offline') return t('myData.offline');
    if (code === 'invalid_credentials') return t('myData.wrongPassword');
    if (code === 'too_many_requests') return t('auth.errors.tooMany');
    return t('auth.errors.unknown');
  };

  const onDownload = async () => {
    setMessage(null);
    try {
      const file = await auth.exportData();
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'fluenture-data.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setMessage(errorText(error));
    }
  };

  const onDelete = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password === '') {
      setMessage(t('auth.errors.required'));
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await auth.deleteAccount(password);
      await events.clear();
      await navigate({ to: '/welcome' });
    } catch (error) {
      setMessage(errorText(error));
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby={`${id}-heading`} className="flex flex-col gap-3">
      <h2
        id={`${id}-heading`}
        className="m-0 text-xs font-black tracking-wider text-muted uppercase"
      >
        {t('myData.title')}
      </h2>
      <Button variant="secondary" onClick={() => void onDownload()}>
        {t('myData.download')}
      </Button>

      {deleting ? (
        <form
          onSubmit={(formEvent) => void onDelete(formEvent)}
          className="flex flex-col gap-3 rounded-2xl bg-incorrect-soft p-4"
        >
          <p className="m-0 text-[15px] font-bold text-incorrect">{t('myData.deleteWarning')}</p>
          <label htmlFor={`${id}-password`} className="text-sm font-extrabold">
            {t('myData.confirmPassword')}
          </label>
          <input
            id={`${id}-password`}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(changeEvent) => {
              setPassword(changeEvent.target.value);
            }}
            className="h-13 rounded-2xl border-2 border-border bg-surface px-4 text-base font-semibold text-text focus:border-nav-active focus:outline-none"
          />
          <div className="flex gap-2.5">
            <Button
              variant="secondary"
              onClick={() => {
                setDeleting(false);
                setPassword('');
                setMessage(null);
              }}
            >
              {t('myData.cancel')}
            </Button>
            <button
              type="submit"
              disabled={busy}
              className="h-13 flex-1 cursor-pointer rounded-button bg-incorrect-button px-4 text-[15px] font-black tracking-wide text-white uppercase disabled:opacity-60"
            >
              {t('myData.deleteForever')}
            </button>
          </div>
        </form>
      ) : (
        <Button
          variant="secondary"
          onClick={() => {
            setDeleting(true);
            setMessage(null);
          }}
        >
          {t('myData.delete')}
        </Button>
      )}

      {message ? (
        <p role="alert" className="m-0 text-sm font-bold text-incorrect">
          {message}
        </p>
      ) : null}
    </section>
  );
}
