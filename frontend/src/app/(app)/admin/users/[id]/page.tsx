import type { Metadata } from 'next';
import UserAdminView from '@/components/app/admin/UserAdminView';

export const metadata: Metadata = {
  title: 'Пользователь',
};

export default async function AdminUserPage({ params }: PageProps<'/admin/users/[id]'>) {
  const { id } = await params;
  const userId = Number(id);
  // Некорректный номер показываем как «пользователь не найден», без запроса к API
  const validId = Number.isInteger(userId) && userId > 0 ? userId : null;

  return <UserAdminView key={id} id={validId} />;
}
