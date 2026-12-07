import type { Metadata } from 'next';
import AssignmentReview from '@/components/app/teacher/AssignmentReview';

export const metadata: Metadata = {
  title: 'Проверка ответов',
};

export default async function AssignmentReviewPage({ params }: PageProps<'/assignments/[id]'>) {
  const { id } = await params;
  const assignmentId = Number(id);
  // Некорректный номер показываем как «назначение не найдено», без запроса к API
  const validId = Number.isInteger(assignmentId) && assignmentId > 0 ? assignmentId : null;

  return <AssignmentReview key={id} id={validId} />;
}
