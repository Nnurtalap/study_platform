import { authApi } from './authorized';

// Личные группы преподавателя: get_group_owned_by_or_404 требует
// organization_id IS NULL, поэтому через /groups группы организаций не видны —
// для них есть отдельные эндпоинты, см. api/organizations.ts

export interface Group {
  id: number;
  name: string;
}

export interface GroupStudent {
  id: number;
  email: string;
}

export interface GroupWithStudents extends Group {
  students: GroupStudent[];
}

export function createGroup(name: string): Promise<Group> {
  return authApi.post<Group>('/api/v1/groups', { name });
}

// Единственное место в API, где можно узнать student_id — состав группы
export function getGroup(id: number): Promise<GroupWithStudents> {
  return authApi.get<GroupWithStudents>(`/api/v1/groups/${id}`);
}

export function enrollStudent(groupId: number, studentEmail: string): Promise<{ detail: string }> {
  return authApi.post<{ detail: string }>(`/api/v1/groups/${groupId}/enrollments`, {
    student_email: studentEmail,
  });
}
