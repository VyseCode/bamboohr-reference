export function Skeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-5" aria-label="Loading content">
      <div className="h-8 w-56 rounded bg-[#e6eae5]" />
      <div className="h-4 w-80 rounded bg-[#eef1ed]" />
      <div className="rounded-2xl border border-[#e2e6e1] bg-white p-5">
        <div className="space-y-3">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="h-10 rounded bg-[#f0f2ef]" />
          ))}
        </div>
      </div>
    </div>
  );
}
