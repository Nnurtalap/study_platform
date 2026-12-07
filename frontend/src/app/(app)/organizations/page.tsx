import type { Metadata } from 'next';
import OrganizationsIndex from '@/components/app/organizations/OrganizationsIndex';

export const metadata: Metadata = {
  title: 'Организации',
};

export default function OrganizationsPage() {
  return <OrganizationsIndex />;
}
