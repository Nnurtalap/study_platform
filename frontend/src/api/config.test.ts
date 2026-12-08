import { describe, expect, it, vi } from 'vitest';
import { API_URL, ApiError, api, apiFetch } from './config';

function mockFetch(impl: (url: URL, init: RequestInit) => Promise<Response> | Response) {
  const fn = vi.fn(impl);
  vi.stubGlobal('fetch', fn);
  return fn;
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function catchApiError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (err) {
    expect(err).toBeInstanceOf(ApiError);
    return err as ApiError;
  }
  throw new Error('expected promise to reject');
}

describe('apiFetch: error messages', () => {
  it('uses a string detail as the message', async () => {
    mockFetch(() => jsonResponse(400, { detail: 'LOGIN_BAD_CREDENTIALS' }));
    const err = await catchApiError(apiFetch('/auth/login'));
    expect(err.status).toBe(400);
    expect(err.detail).toBe('LOGIN_BAD_CREDENTIALS');
    expect(err.message).toBe('LOGIN_BAD_CREDENTIALS');
  });

  it('joins pydantic validation messages', async () => {
    const detail = [
      { loc: ['body', 'email'], msg: 'value is not a valid email address', type: 'value_error' },
      { loc: ['body', 'password'], msg: 'String should have at least 15 characters', type: 'x' },
    ];
    mockFetch(() => jsonResponse(422, { detail }));
    const err = await catchApiError(apiFetch('/auth/register'));
    expect(err.status).toBe(422);
    expect(err.detail).toEqual(detail);
    expect(err.message).toBe(
      'value is not a valid email address. String should have at least 15 characters',
    );
  });

  it('uses reason from an object detail', async () => {
    const detail = { code: 'PASSWORD_COMPROMISED', reason: 'Password found in breaches' };
    mockFetch(() => jsonResponse(400, { detail }));
    const err = await catchApiError(apiFetch('/x'));
    expect(err.detail).toEqual(detail);
    expect(err.message).toBe('Password found in breaches');
  });

  it('falls back to a generic message with the status', async () => {
    mockFetch(() => jsonResponse(500, { detail: { code: 'X' } }));
    const err = await catchApiError(apiFetch('/x'));
    expect(err.message).toBe('Ошибка запроса (500)');
  });

  it('uses the whole body when there is no detail field', async () => {
    mockFetch(() => new Response('Internal Server Error', { status: 500 }));
    const err = await catchApiError(apiFetch('/x'));
    expect(err.detail).toBe('Internal Server Error');
    expect(err.message).toBe('Internal Server Error');
  });

  it('handles an empty error body', async () => {
    mockFetch(() => new Response(null, { status: 502 }));
    const err = await catchApiError(apiFetch('/x'));
    expect(err.detail).toBeNull();
    expect(err.message).toBe('Ошибка запроса (502)');
  });
});

describe('apiFetch: request building', () => {
  it('adds params, skipping null and undefined', async () => {
    const fetchMock = mockFetch(() => jsonResponse(200, []));
    await apiFetch('/tasks', {
      params: { topic_id: 3, active: false, q: 'a b', skip: undefined, none: null, empty: '' },
    });
    const url = fetchMock.mock.calls[0][0];
    expect(url.origin + url.pathname).toBe(`${API_URL}/tasks`);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      topic_id: '3',
      active: 'false',
      q: 'a b',
      empty: '',
    });
  });

  it('serializes object bodies as JSON with Content-Type', async () => {
    const fetchMock = mockFetch(() => jsonResponse(201, { id: 1 }));
    const result = await api.post<{ id: number }>('/tests', { title: 'T' }, {
      headers: { 'X-Extra': '1' },
    });
    expect(result).toEqual({ id: 1 });
    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"title":"T"}');
    expect(init.headers).toEqual({ 'Content-Type': 'application/json', 'X-Extra': '1' });
  });

  it('passes raw bodies through without a JSON Content-Type', async () => {
    const fetchMock = mockFetch(() => jsonResponse(200, {}));
    const form = new URLSearchParams({ username: 'a', password: 'b' });
    await api.post('/auth/login', form);
    const init = fetchMock.mock.calls[0][1];
    expect(init.body).toBe(form);
    expect(init.headers).toEqual({});
  });

  it('sends no body when none is given', async () => {
    const fetchMock = mockFetch(() => jsonResponse(200, {}));
    await api.get('/me', { credentials: 'include' });
    const init = fetchMock.mock.calls[0][1];
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
    expect(init.credentials).toBe('include');
  });
});

describe('apiFetch: responses', () => {
  it('returns undefined for 204 without reading the body', async () => {
    const response = new Response(null, { status: 204 });
    const textSpy = vi.spyOn(response, 'text');
    mockFetch(() => response);
    await expect(api.delete('/tests/1')).resolves.toBeUndefined();
    expect(textSpy).not.toHaveBeenCalled();
  });

  it('returns null for an empty 200 body', async () => {
    mockFetch(() => new Response('', { status: 200 }));
    await expect(apiFetch('/x')).resolves.toBeNull();
  });

  it('returns non-JSON text as is', async () => {
    mockFetch(() => new Response('ok', { status: 200 }));
    await expect(apiFetch('/x')).resolves.toBe('ok');
  });

  it('turns a network failure into ApiError with status 0', async () => {
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    const err = await catchApiError(apiFetch('/x'));
    expect(err.status).toBe(0);
    expect(err.detail).toBeNull();
    expect(err.message).toBe('Не удалось связаться с сервером');
    expect(err.name).toBe('ApiError');
  });
});
