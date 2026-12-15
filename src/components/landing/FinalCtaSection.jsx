import { ArrowRight } from 'lucide-react';
import { Button } from '../common/Button';
import { Reveal } from '../common/Reveal';

/**
 * Clean closing CTA section.
 */
export function FinalCtaSection() {
  return (
    <section className="bg-stone-50 py-20 text-navy-900 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-8 rounded-xl border border-navy-900 bg-navy-900 px-6 py-12 text-white sm:px-12 sm:py-16 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
                Ready to simplify building repairs?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Create a Resident account or sign in to open your PropertyCare
                workspace.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Button to="/get-started" variant="primary" size="lg">
                Create Resident account
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button to="/login" variant="outline-dark" size="lg">
                Sign in
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
