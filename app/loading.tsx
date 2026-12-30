export default function Loading() {
  return (
    <div role="status" className="flex min-h-svh items-center justify-center gap-3 p-6">
      <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
      <span>Memuat halaman...</span>
    </div>
  );
}
