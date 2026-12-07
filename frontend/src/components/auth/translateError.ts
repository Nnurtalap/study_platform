import { ApiError } from '@/api/config';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '@/api/auth/auth';

const PASSWORD_LENGTH_MESSAGE =
  `Пароль должен содержать от ${MIN_PASSWORD_LENGTH} до ${MAX_PASSWORD_LENGTH} символов`;

// detail приходит либо строкой-кодом, либо объектом { code, reason },
// либо массивом ошибок валидации pydantic.
const MESSAGES: Record<string, string> = {
  // Вход (fastapi-users)
  LOGIN_BAD_CREDENTIALS: 'Неверная почта или пароль',
  LOGIN_USER_NOT_VERIFIED: 'Почта не подтверждена — завершите регистрацию по коду из письма',

  // Авторизация по кодам из письма (core/services/email_auth_service.py)
  CODE_INVALID_OR_EXPIRED: 'Код неверен или устарел — запросите новый',
  PASSWORD_LENGTH_15_128: PASSWORD_LENGTH_MESSAGE,
  PASSWORD_COMPROMISED: 'Этот пароль встречался в утечках — придумайте другой',
  PASSWORD_CHECK_UNAVAILABLE: 'Не удалось проверить пароль на утечки — попробуйте позже',
  CURRENT_PASSWORD_INVALID: 'Текущий пароль указан неверно',
  AUTHENTICATION_REQUIRED: 'Сессия истекла, войдите снова',
  TOO_MANY_REQUESTS: 'Слишком много попыток — подождите и повторите позже',
  REQUEST_TOO_LARGE: 'Запрос слишком большой',

  // Ошибки кабинета: бэкенд пока отдаёт их английским текстом
  'Assignment not found': 'Тест не найден или не назначен вам',
  'Assignment already completed': 'Тест уже завершён',
  'Assignment deadline has passed': 'Срок сдачи теста истёк',
  'Answer all tasks before completing the test': 'Ответьте на все задания, чтобы завершить тест',
  'This task is not part of the assigned test': 'Это задание не входит в тест',
  'You have already submitted an answer for this task': 'Ответ на это задание уже отправлен',
  'Submission not found': 'Ответ не найден',

  // Библиотека преподавателя
  'Subject with this name or slug already exists': 'Предмет с таким названием или кодом уже существует',
  'Subject not found': 'Предмет не найден',
  'Topic with this name already exists in this subject': 'Тема с таким названием уже есть в этом предмете',
  'Topic does not exist': 'Тема не найдена — выберите другую',
  'Task not found': 'Задание не найдено',
  'Task does not exist': 'Задание не найдено или создано другим преподавателем',

  // Тесты и назначения
  'Test not found': 'Тест не найден или создан другим преподавателем',
  'This task is already in the test': 'Это задание уже есть в тесте',
  'Assigned test cannot be modified': 'Тест уже назначен — состав заданий менять нельзя',
  'Cannot assign an empty test': 'Нельзя назначить пустой тест — сначала добавьте задания',
  'Student does not exist': 'Студент с таким номером не найден',
  'This user is not a student': 'Этот пользователь не студент',
  'Student is inactive': 'Аккаунт студента отключён',
  'Invalid assignment target': 'Не удалось назначить тест — проверьте получателя',

  // Проверка ответов
  'assignment is not found': 'Назначение не найдено или создано другим преподавателем',
  'submission not found': 'Ответ не найден или относится к чужому назначению',
  'Submission task is not part of the assigned test': 'Задание этого ответа не входит в назначенный тест',
  'Score exceeds maximum points': 'Балл больше максимального за это задание',

  // Группы
  'Group not found': 'Группа не найдена или принадлежит другому преподавателю',
  'Group does not exist or is not yours': 'Группа не найдена или принадлежит другому преподавателю',
  'Group has no active students': 'В группе нет активных студентов — сначала добавьте студентов',
  'User with this email not found': 'Пользователь с такой почтой не найден',
  'Student is already enrolled in this group': 'Студент уже в этой группе',
  // Опечатка в detail бэкенда — сопоставление должно совпадать дословно
  'student is alredy enrolled': 'Студент уже в этой группе',

  // Организации
  'Organization not found': 'Организация не найдена или вы больше не её участник',
  'Access denied': 'Недостаточно прав в этой организации',
  'Member not found': 'Участник не найден',
  'User is already a member': 'Этот пользователь уже в организации',

  // Часть проверок на бэкенде поднимает HTTPException без detail —
  // FastAPI подставляет стандартную фразу по статусу
  Forbidden: 'Недостаточно прав для этого действия',
  'Not Found': 'Не найдено',
  Conflict: 'Действие уже выполнено или конфликтует с текущим состоянием',
};

// Ошибки валидации pydantic приходят массивом [{ msg }], а не строкой-кодом,
// поэтому их узнаём по подстроке в уже склеенном сообщении
const VALIDATION_MESSAGES: [needle: string, message: string][] = [
  ['Specify exactly one of student_id or group_id', 'Выберите одного получателя: группу или студента'],
  ['Input should be greater than 0', 'Значение должно быть больше нуля'],
  ['valid email address', 'Укажите корректный адрес почты'],
  ['Input should be a valid datetime', 'Укажите дату и время'],
  ['String should match pattern', 'Код состоит из шести цифр'],
  ['at least 15 characters', PASSWORD_LENGTH_MESSAGE],
  ['at most 128 characters', PASSWORD_LENGTH_MESSAGE],
  ['Extra inputs are not permitted', 'Форма отправила лишнее поле — обновите страницу'],
];

function getErrorCode(error: unknown): unknown {
  if (!(error instanceof ApiError)) return null;

  const { detail } = error;
  if (typeof detail === 'object' && detail !== null && 'code' in detail) {
    return (detail as { code: unknown }).code;
  }

  return detail;
}

export function translateError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Что-то пошло не так, попробуйте позже.';
  }

  if (error.status === 0) {
    return 'Сервер недоступен';
  }

  // Конкретное сообщение бэкенда всегда важнее общей формулировки по статусу
  const code = getErrorCode(error);
  if (typeof code === 'string' && Object.hasOwn(MESSAGES, code)) {
    return MESSAGES[code];
  }

  if (error.status === 401) {
    return 'Сессия истекла, войдите снова';
  }

  if (error.status === 403) {
    // detail у ролевых проверок уже на русском — показываем его, если он есть
    return typeof error.detail === 'string' ? error.detail : 'Недостаточно прав для этого действия';
  }

  if (error.status === 404) {
    return 'Не найдено';
  }

  if (error.status === 409) {
    return 'Действие уже выполнено или конфликтует с текущим состоянием';
  }

  if (error.status === 429) {
    return 'Слишком много попыток — подождите и повторите позже';
  }

  if (error.status === 422) {
    const match = VALIDATION_MESSAGES.find(([needle]) => error.message.includes(needle));
    return match ? match[1] : 'Проверьте правильность заполнения полей';
  }

  return error.message;
}
