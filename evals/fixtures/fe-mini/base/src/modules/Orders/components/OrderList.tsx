import { EmptyState } from '../../../components/EmptyState';
import { ErrorState } from '../../../components/ErrorState';
import { Spinner } from '../../../components/Spinner';
import { useOrders } from '../hooks/useOrders';

export function OrderList({ status }: { status: string }) {
  const { data, isPending, isError, refetch } = useOrders(status);

  if (isPending) return <Spinner />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (data.length === 0) return <EmptyState message="Không có đơn hàng" />;

  return (
    <ul>
      {data.map((o) => (
        <li key={o.id}>
          {o.status} — {o.total}
        </li>
      ))}
    </ul>
  );
}
