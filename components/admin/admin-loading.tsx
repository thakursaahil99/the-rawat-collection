export function AdminLoading() {
  return (
    <div aria-busy="true" className="space-y-4">
      <div className="h-12 w-64 animate-pulse bg-muted" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse bg-muted" />
        ))}
      </div>
      <div className="h-80 animate-pulse bg-muted" />
    </div>
  );
}
