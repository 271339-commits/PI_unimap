import type { AuthUser } from '../types/auth';
import { apiClient } from './httpClient';

export async function loginRequest(
  email: string,
  password: string
): Promise<{ token: string; user: AuthUser }> {
  const { data } = await apiClient.post<{ token: string; user: AuthUser }>(
    '/auth/login',
    { email, password }
  );
  return data;
}

export async function fetchMeRequest(): Promise<AuthUser> {
  const { data } = await apiClient.get<{ user: AuthUser }>('/auth/me');
  return data.user;
}
