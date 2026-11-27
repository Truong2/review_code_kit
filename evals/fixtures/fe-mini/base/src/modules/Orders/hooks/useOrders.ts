import { useQuery } from '@tanstack/react-query';
import { api } from '../../../services/api';

export interface Order {
  id: string;
  status: string;
  total: string;
}

export const orderKeys = {
  all: ['orders'] as const,
  list: (status: string) => [...orderKeys.all, 'list', { status }] as const,
};

export function useOrders(status: string) {
  return useQuery({
    queryKey: orderKeys.list(status),
    queryFn: () => api.get<Order[]>(`/orders?status=${encodeURIComponent(status)}`),
  });
}
