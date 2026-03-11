export function LoadingQuick() {
  return (
    <div className="space-y-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-6">
      <p className="text-xl">Generating your try-on...</p>
      <div className="h-2 w-full overflow-hidden rounded bg-[var(--border)]">
        <div className="h-full w-1/2 animate-pulse bg-[var(--accent)]" />
      </div>
      <p className="text-sm text-[var(--muted-foreground)]">This usually takes around 5-10 seconds.</p>
    </div>
  );
}
