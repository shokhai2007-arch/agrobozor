export default function ProductCardSkeleton() {
  return (
    <div className="bg-[var(--tg-surface)] rounded-card overflow-hidden shadow-sm">
      <div className="aspect-[4/3] skeleton" />
      <div className="p-3 space-y-2">
        <div className="h-3.5 skeleton rounded w-4/5" />
        <div className="h-3 skeleton rounded w-2/5" />
        <div className="h-4 skeleton rounded w-1/2 mt-1" />
      </div>
    </div>
  );
}
