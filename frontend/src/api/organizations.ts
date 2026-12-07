import { authApi } from './authorized';
import { toAwareIso } from './tests';
import type { TestAssignment } from './tests';

// Роль внутри организации не связана с глобальной ролью аккаунта:
// студент платформы может быть владельцем своей организации.
export type OrganizationRole = 'owner' | 'admin' | 'teacher' | 'student';

// Роли, которые можно выдать при добавлении участника (OrganizationMemberCreate)
export type InviteRole = 'teacher' | 'student';

// Роли, на которые владелец может сменить участника (OrganizationMemberRoleUpdate)
export type AssignableRole = 'admin' | 'teacher' | 'student';

export interface Organization {
  id: number;
  name: string;
  is_active: boolean;
  created_at: string;
}

export interface MyOrganization extends Organization {
  role: OrganizationRole;
}

export interface OrganizationMember {
  id: number;
  email: string;
  role: OrganizationRole;
  user_id: number;
  is_active: boolean;
  joined_at: string;
}

export interface OrganizationGroup {
  id: number;
  name: string;
  teacher_id: number;
  organization_id: number;
}

export interface OrganizationStudent {
  id: number;
  email: string;
}

export interface OrganizationEnrollment {
  id: number;
  group_id: number;
  student_id: number;
  joined_at: string;
}

// Пределы пагинации жёстко заданы в Query(...) на бэкенде: limit ≤ 100
export const PAGE_SIZE = 100;

type Page = { limit?: number; offset?: number };

export function createOrganization(name: string): Promise<Organization> {
  return authApi.post<Organization>('/api/v1/organizations', { name });
}

// Единственный список, который бэкенд отдаёт сам: организации, где вы участник
export function listMyOrganizations(page: Page = {}): Promise<MyOrganization[]> {
  return authApi.get<MyOrganization[]>('/api/v1/organizations', {
    params: { limit: page.limit ?? PAGE_SIZE, offset: page.offset ?? 0 },
  });
}

// Доступно только владельцу и администратору — у преподавателя будет 403
export function listMembers(organizationId: number, page: Page = {}): Promise<OrganizationMember[]> {
  return authApi.get<OrganizationMember[]>(`/api/v1/organizations/${organizationId}/members`, {
    params: { limit: page.limit ?? PAGE_SIZE, offset: page.offset ?? 0 },
  });
}

// Участник добавляется по номеру аккаунта: поиска по почте у бэкенда нет
export function addMember(
  organizationId: number,
  userId: number,
  role: InviteRole,
): Promise<OrganizationMember> {
  return authApi.post<OrganizationMember>(`/api/v1/organizations/${organizationId}/members`, {
    user_id: userId,
    role,
  });
}

export function updateMemberStatus(
  organizationId: number,
  membershipId: number,
  isActive: boolean,
): Promise<OrganizationMember> {
  return authApi.patch<OrganizationMember>(
    `/api/v1/organizations/${organizationId}/members/${membershipId}`,
    { is_active: isActive },
  );
}

// Менять роль может только владелец
export function updateMemberRole(
  organizationId: number,
  membershipId: number,
  role: AssignableRole,
): Promise<OrganizationMember> {
  return authApi.patch<OrganizationMember>(
    `/api/v1/organizations/${organizationId}/members/${membershipId}/role`,
    { role },
  );
}

export function createOrganizationGroup(
  organizationId: number,
  name: string,
  teacherId: number,
): Promise<OrganizationGroup> {
  return authApi.post<OrganizationGroup>(`/api/v1/organizations/${organizationId}/groups`, {
    name,
    teacher_id: teacherId,
  });
}

// Преподаватель видит только свои группы, владелец и администратор — все
export function listOrganizationGroups(
  organizationId: number,
  page: Page = {},
): Promise<OrganizationGroup[]> {
  return authApi.get<OrganizationGroup[]>(`/api/v1/organizations/${organizationId}/groups`, {
    params: { limit: page.limit ?? PAGE_SIZE, offset: page.offset ?? 0 },
  });
}

export function listOrganizationGroupStudents(
  organizationId: number,
  groupId: number,
  page: Page = {},
): Promise<OrganizationStudent[]> {
  return authApi.get<OrganizationStudent[]>(
    `/api/v1/organizations/${organizationId}/groups/${groupId}/students`,
    { params: { limit: page.limit ?? PAGE_SIZE, offset: page.offset ?? 0 } },
  );
}

// Добавить в группу можно только участника организации с ролью student
export function addStudentToOrganizationGroup(
  organizationId: number,
  groupId: number,
  studentId: number,
): Promise<OrganizationEnrollment> {
  return authApi.post<OrganizationEnrollment>(
    `/api/v1/organizations/${organizationId}/groups/${groupId}/enrollments`,
    { student_id: studentId },
  );
}

export function removeStudentFromOrganizationGroup(
  organizationId: number,
  groupId: number,
  studentId: number,
): Promise<void> {
  return authApi.delete<void>(
    `/api/v1/organizations/${organizationId}/groups/${groupId}/students/${studentId}`,
  );
}

// Назначение теста группе организации: тест всё равно должен принадлежать вам
export function assignTestToOrganizationGroup(
  organizationId: number,
  groupId: number,
  testId: number,
  dueDateLocal?: string,
): Promise<TestAssignment> {
  return authApi.post<TestAssignment>(
    `/api/v1/organizations/${organizationId}/groups/${groupId}/assignments`,
    { test_id: testId, due_date: dueDateLocal ? toAwareIso(dueDateLocal) : null },
  );
}
