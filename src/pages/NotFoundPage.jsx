import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/common/Button';

/**
 * Clean 404 fallback page on warm off-white.
 */
export function NotFoundPage() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-xs font-medium uppercase tracking-widest text-slate-400">
        404
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm text-slate-600">
        The page you are looking for does not exist or may have moved.
      </p>
      <Button to="/" variant="primary" size="md" className="mt-7">
        <ArrowLeft className="h-4 w-4" />
        Back to home
      </Button>
    </section>
  );
}
