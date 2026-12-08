import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="standalone">
      <h1>Page not found</h1>
      <p>This page may have moved, or the link may have expired.</p>
      <Link className="btn btn-primary" href="/dashboard">
        Open workspace
      </Link>
    </main>
  );
}
