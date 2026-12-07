import type { SubmissionStatus } from './assignments';
import { authApi } from './authorized';

// Ручная оценка преподавателя (core/models/submission_grade.py).
// Это отдельная сущность от ИИ-разбора `analys`: разбор пока не подключён,
// а оценка ставится человеком через POST /submission/{id}/grade.
export interface SubmissionGrade {
  id: number;
  submission_id: number;
  score: number;
  feedback: string | null;
  graded_by_id: number;
  graded_at: string;
}

// Ответ студента в выдаче преподавателя
export interface StudentAnswer {
  id: number;
  student_id: number;
  task_id: number;
  test_assignment_id: number;
  answer_text: string;
  status: SubmissionStatus;
  grade: SubmissionGrade | null;
}

export interface AssignmentResult {
  total_tasks: number;
  submitted_tasks: number;
  graded_tasks: number;
  max_points: number;
  earned_points: number;
  is_fully_graded: boolean;
}

export interface StudentAssignmentResult extends AssignmentResult {
  student_id: number;
}

export const PAGE_SIZE = 100;

type Page = { limit?: number; offset?: number };

// Все ответы по назначению. Бэкенд проверяет, что назначение создали вы.
export function listAssignmentAnswers(
  assignmentId: number,
  page: Page = {},
): Promise<StudentAnswer[]> {
  return authApi.get<StudentAnswer[]>(`/api/v1/test-assignment/${assignmentId}/submissions`, {
    params: { limit: page.limit ?? PAGE_SIZE, offset: page.offset ?? 0 },
  });
}

// Повторный вызов перезаписывает оценку: эндпоинт идемпотентен по submission_id
export function gradeSubmission(
  submissionId: number,
  score: number,
  feedback?: string,
): Promise<SubmissionGrade> {
  return authApi.post<SubmissionGrade>(`/api/v1/submission/${submissionId}/grade`, {
    score,
    feedback: feedback?.trim() ? feedback.trim() : null,
  });
}

// Сводка по всем студентам назначения
export function listAssignmentResults(
  assignmentId: number,
  page: Page = {},
): Promise<StudentAssignmentResult[]> {
  return authApi.get<StudentAssignmentResult[]>(`/api/v1/test-assignment/${assignmentId}/results`, {
    params: { limit: page.limit ?? PAGE_SIZE, offset: page.offset ?? 0 },
  });
}

// Сводка по одному студенту (student_id из ответа не возвращается)
export function getStudentResult(
  assignmentId: number,
  studentId: number,
): Promise<AssignmentResult> {
  return authApi.get<AssignmentResult>(
    `/api/v1/test-assignment/${assignmentId}/students/${studentId}/results`,
  );
}
