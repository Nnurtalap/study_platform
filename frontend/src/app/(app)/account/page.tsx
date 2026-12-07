import type { Metadata } from 'next';
import Account from '@/components/app/account/Account';

export const metadata: Metadata = {
  title: 'Аккаунт',
};

export default function AccountPage() {
  return <Account />;
}
