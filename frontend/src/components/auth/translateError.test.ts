import { describe, expect, it } from 'vitest';
import { ApiError } from '@/api/config';
import { translateError } from './translateError';

const err = (status: number, detail: unknown, message = 'raw message') =>
  new ApiError(status, detail, message);

describe('translateError', () => {
  it('returns a generic message for non-ApiError values', () => {
    expect(translateError(new Error('boom'))).toBe('Что-то пошло не так, попробуйте позже.');
    expect(translateError('x')).toBe('Что-то пошло не так, попробуйте позже.');
    expect(translateError(null)).toBe('Что-то пошло не так, попробуйте позже.');
  });

  it('reports network failures (status 0)', () => {
    expect(translateError(err(0, null))).toBe('Сервер недоступен');
  });

  it('translates a string code', () => {
    expect(translateError(err(400, 'LOGIN_BAD_CREDENTIALS'))).toBe('Неверная почта или пароль');
  });

  it('translates the code of an object detail', () => {
    expect(
      translateError(err(400, { code: 'PASSWORD_LENGTH_15_128', reason: 'x' })),
    ).toBe('Пароль должен содержать от 15 до 128 символов');
  });

  it('translates known English backend details verbatim, including the typo', () => {
    expect(translateError(err(400, 'Assignment deadline has passed'))).toBe(
      'Срок сдачи теста истёк',
    );
    expect(translateError(err(400, 'student is alredy enrolled'))).toBe(
      'Студент уже в этой группе',
    );
  });

  it('prefers a specific message over the status fallback', () => {
    expect(translateError(err(404, 'Group not found'))).toBe(
      'Группа не найдена или принадлежит другому преподавателю',
    );
    expect(translateError(err(401, 'LOGIN_USER_NOT_VERIFIED'))).toBe(
      'Почта не подтверждена — завершите регистрацию по коду из письма',
    );
  });

  it('does not match inherited object keys', () => {
    expect(translateError(err(400, 'toString'))).toBe('raw message');
  });

  it('falls back by status', () => {
    expect(translateError(err(401, 'whatever'))).toBe('Сессия истекла, войдите снова');
    expect(translateError(err(404, 'whatever'))).toBe('Не найдено');
    expect(translateError(err(409, 'whatever'))).toBe(
      'Действие уже выполнено или конфликтует с текущим состоянием',
    );
    expect(translateError(err(429, null))).toBe(
      'Слишком много попыток — подождите и повторите позже',
    );
  });

  it('shows a 403 string detail as is, otherwise a generic message', () => {
    expect(translateError(err(403, 'Только для преподавателей'))).toBe(
      'Только для преподавателей',
    );
    expect(translateError(err(403, { code: 'X' }))).toBe('Недостаточно прав для этого действия');
  });

  it('translates 422 validation messages by substring', () => {
    const detail = [{ loc: ['body', 'email'], msg: 'x', type: 'y' }];
    expect(
      translateError(err(422, detail, 'value is not a valid email address: bad')),
    ).toBe('Укажите корректный адрес почты');
    expect(
      translateError(err(422, detail, 'String should have at least 15 characters')),
    ).toBe('Пароль должен содержать от 15 до 128 символов');
    expect(translateError(err(422, detail, 'something unknown'))).toBe(
      'Проверьте правильность заполнения полей',
    );
  });

  it('returns the ApiError message for other statuses', () => {
    expect(translateError(err(500, null, 'Ошибка запроса (500)'))).toBe('Ошибка запроса (500)');
  });
});
