export function LoadingPage() {
  return (
    <div className="grid min-h-screen place-items-center p-4">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-4">Cargando…</h2>
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-[3px] border-muted border-t-primary"></div>
      </div>
    </div>
  );
}
