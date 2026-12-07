import type { Metadata } from 'next';
import AssignmentsIndex from '@/components/app/teacher/AssignmentsIndex';

export const metadata: Metadata = {
  title: 'Проверка',
};

export default function AssignmentsPage() {
  return <AssignmentsIndex />;
}
