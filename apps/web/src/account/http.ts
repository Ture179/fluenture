/**
 * Calls to the Fluenture API on the same origin (ADR 0011): the session travels in an
 * HttpOnly cookie and every unsafe request echoes the XSRF-TOKEN cookie in a header.
 */

export type ApiErrorCode =
  | 'offline'
  | 'invalid_input'
  | 'invalid_credentials'
  | 'email_taken'
  | 'too_many_requests'
  | 'unauthenticated'
  | 'forbidden'
  | 'invalid_link'
  | 'unknown';

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly status = 0,
    /** Per-field codes for invalid input: "required", "invalid", "length". */
    readonly fields: Readonly<Record<string, string>> = {},
  ) {
    super(code);
    this.name = 'ApiError';
  }
}

const KNOWN_CODES = new Set<string>([
  'invalid_input',
  'invalid_credentials',
  'email_taken',
  'too_many_requests',
  'unauthenticated',
  'forbidden',
  'invalid_link',
]);

function readCookie(name: string): string | undefined {
  const prefix = `${name}=`;
  return document.cookie
    .split('; ')
    .find((part) => part.startsWith(prefix))
    ?.slice(prefix.length);
}

async function send(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(path, { credentials: 'same-origin', ...init });
  } catch {
    throw new ApiError('offline');
  }
}

async function csrfToken(): Promise<string> {
  const existing = readCookie('XSRF-TOKEN');
  if (existing) return existing;
  await send('/api/auth/csrf', { method: 'GET' });
  return readCookie('XSRF-TOKEN') ?? '';
}

async function toError(response: Response): Promise<ApiError> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = undefined;
  }
  const { error, fields } = (body ?? {}) as { error?: unknown; fields?: unknown };
  const code =
    typeof error === 'string' && KNOWN_CODES.has(error) ? (error as ApiErrorCode) : 'unknown';
  const fieldCodes = fields && typeof fields === 'object' ? (fields as Record<string, string>) : {};
  return new ApiError(code, response.status, fieldCodes);
}

export async function apiGet<T>(path: string): Promise<T> {
  const response = await send(path, { method: 'GET', headers: { Accept: 'application/json' } });
  if (!response.ok) throw await toError(response);
  return (await response.json()) as T;
}

/** GET a file to download, such as the data export. */
export async function apiDownload(path: string): Promise<Blob> {
  const response = await send(path, { method: 'GET' });
  if (!response.ok) throw await toError(response);
  return response.blob();
}

export async function apiDelete(path: string, body: unknown): Promise<void> {
  const response = await send(path, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-XSRF-TOKEN': await csrfToken(),
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await toError(response);
}

/** POST with a JSON body. Returns the parsed body, or undefined for an empty response. */
export async function apiPost<T>(path: string, body?: unknown): Promise<T | undefined> {
  const response = await send(path, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-XSRF-TOKEN': await csrfToken(),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw await toError(response);
  const text = await response.text();
  return text === '' ? undefined : (JSON.parse(text) as T);
}
