import type { Metadata } from 'next';
import OrganizationView from '@/components/app/organizations/OrganizationView';

export const metadata: Metadata = {
  title: 'Организация',
};

export default async function OrganizationPage({ params }: PageProps<'/organizations/[id]'>) {
  const { id } = await params;
  const organizationId = Number(id);
  // Некорректный номер показываем как «организация не найдена», без запроса к API
  const validId = Number.isInteger(organizationId) && organizationId > 0 ? organizationId : null;

  return <OrganizationView key={id} id={validId} />;
}
