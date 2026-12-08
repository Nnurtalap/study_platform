import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/config';
import { useMutation } from './useMutation';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useMutation', () => {
  it('starts idle', () => {
    const { result } = renderHook(() => useMutation(async () => 1));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.rawError).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('run passes arguments, toggles isLoading and returns the result', async () => {
    const pending = deferred<string>();
    const action = vi.fn((a: number, b: string) => {
      void a;
      void b;
      return pending.promise;
    });
    const { result } = renderHook(() => useMutation(action));

    let runPromise!: Promise<string | undefined>;
    act(() => {
      runPromise = result.current.run(1, 'x');
    });
    expect(action).toHaveBeenCalledWith(1, 'x');
    expect(result.current.isLoading).toBe(true);

    await act(async () => {
      pending.resolve('done');
      await runPromise;
    });
    await expect(runPromise).resolves.toBe('done');
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('run stores and translates an error, returning undefined', async () => {
    const apiError = new ApiError(404, 'Group not found', 'Group not found');
    const { result } = renderHook(() =>
      useMutation(async () => {
        throw apiError;
      }),
    );

    let value: unknown = 'unset';
    await act(async () => {
      value = await result.current.run();
    });
    expect(value).toBeUndefined();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.rawError).toBe(apiError);
    expect(result.current.error).toBe('Группа не найдена или принадлежит другому преподавателю');
  });

  it('runOk reports success and failure as a boolean', async () => {
    let shouldFail = true;
    const { result } = renderHook(() =>
      useMutation(async () => {
        if (shouldFail) throw new ApiError(0, null, 'offline');
      }),
    );

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.runOk();
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe('Сервер недоступен');

    shouldFail = false;
    await act(async () => {
      ok = await result.current.runOk();
    });
    expect(ok).toBe(true);
    // Новая попытка сбрасывает прошлую ошибку
    expect(result.current.rawError).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('reset clears the error', async () => {
    const { result } = renderHook(() =>
      useMutation(async () => {
        throw new Error('boom');
      }),
    );
    await act(async () => {
      await result.current.run();
    });
    expect(result.current.error).toBe('Что-то пошло не так, попробуйте позже.');

    act(() => result.current.reset());
    expect(result.current.rawError).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('keeps run, runOk and reset stable across renders', () => {
    const { result, rerender } = renderHook(() => useMutation(async () => 1));
    const first = result.current;
    rerender();
    expect(result.current.run).toBe(first.run);
    expect(result.current.runOk).toBe(first.runOk);
    expect(result.current.reset).toBe(first.reset);
  });
});
