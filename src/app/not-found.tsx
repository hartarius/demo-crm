import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <div className="text-6xl font-bold text-brand-500">404</div>
        <p className="mt-2 text-zinc-500">The page you were looking for could not be found.</p>
        <Link href="/" className="btn-primary mt-6">Back to dashboard</Link>
      </div>
    </main>
  );
}
