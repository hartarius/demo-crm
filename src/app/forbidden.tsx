import Link from "next/link";

export default function Forbidden() {
  return (
    <main className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <div className="text-6xl font-bold text-brand-500">403</div>
        <p className="mt-2 text-zinc-500">You are not allowed to view this page.</p>
        <Link href="/" className="btn-primary mt-6">Back to dashboard</Link>
      </div>
    </main>
  );
}
