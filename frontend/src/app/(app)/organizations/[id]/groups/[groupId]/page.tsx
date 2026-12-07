import type { Metadata } from 'next';
import OrganizationGroupView from '@/components/app/organizations/OrganizationGroupView';

export const metadata: Metadata = {
  title: 'Группа организации',
};

export default async function OrganizationGroupPage({
  params,
}: PageProps<'/organizations/[id]/groups/[groupId]'>) {
  const { id, groupId } = await params;
  const organizationId = Number(id);
  const group = Number(groupId);

  return (
    <OrganizationGroupView
      key={`${id}:${groupId}`}
      organizationId={Number.isInteger(organizationId) && organizationId > 0 ? organizationId : null}
      groupId={Number.isInteger(group) && group > 0 ? group : null}
    />
  );
}
