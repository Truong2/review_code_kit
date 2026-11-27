export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert">
      <p>Không tải được dữ liệu.</p>
      <button type="button" onClick={onRetry}>
        Thử lại
      </button>
    </div>
  );
}
