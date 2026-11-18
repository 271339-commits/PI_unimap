export type Role = 'STUDENT' | 'PROFESSOR' | 'ADMIN';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  professorId: string | null;
}
