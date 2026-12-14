export type Role = 'member' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  access: { active: boolean; plan: string | null; endsAt: string | null };
  createdAt?: string;
}

export interface Session {
  token: string;
  user: User;
}
