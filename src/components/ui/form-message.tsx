export function FormMessage({ error, ok }: { error?: string | null; ok?: string | null }) {
  if (error) return <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>;
  if (ok) return <p className="rounded-xl bg-primary-soft px-4 py-3 text-sm text-primary-strong">{ok}</p>;
  return null;
}
