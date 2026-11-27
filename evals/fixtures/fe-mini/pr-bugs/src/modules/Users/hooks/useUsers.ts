import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../services/api';

export interface User {
  id: string;
  name: string;
  email: string;
  bio: string;
}

export function useUsers(keyword: string) {
  return useQuery({
    queryKey: ['users'],
    queryFn: () => api.get<User[]>(`/users?keyword=${encodeURIComponent(keyword)}`),
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { email: string; name: string }) => api.post<User>('/users', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}
