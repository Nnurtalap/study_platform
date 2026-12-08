import type { Metadata } from 'next';
import UsersIndex from '@/components/app/admin/UsersIndex';

export const metadata: Metadata = {
  title: 'Пользователи',
};

export default function AdminUsersPage() {
  return <UsersIndex />;
}
