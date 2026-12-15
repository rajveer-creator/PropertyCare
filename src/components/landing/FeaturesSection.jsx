import { motion, useReducedMotion } from 'framer-motion';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Star,
  UserCheck,
} from 'lucide-react';

/**
 * Asymmetric Bento Grid with purposeful animations inside every mini UI preview.
 */
export function FeaturesSection() {
  const shouldReduceMotion = useReducedMotion();

  const cardEntrance = (delay = 0) => ({
    initial: shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] },
  });

  return (
    <section
      id="features"
      className="scroll-mt-20 bg-white py-16 text-navy-900 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-electric-500">
              Features
            </p>
            <h2 className="mt-2.5 text-2xl font-bold tracking-[-0.025em] text-navy-900 sm:text-3xl lg:text-4xl">
              Everything needed to keep repairs moving.
            </h2>
          </div>
          <p className="max-w-sm text-sm text-slate-600">
            Built for residents, managers, and repair staff without clutter.
          </p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* 1. Easy Repair Requests (request card appears + priority pills stagger) */}
          <motion.div
            {...cardEntrance(0)}
            className="flex flex-col justify-between rounded-xl border border-stone-200 bg-stone-50 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-surface lg:col-span-7 sm:p-8"
          >
            <div>
              <span className="font-mono text-[11px] font-medium text-electric-500">
                RESIDENT INTAKE
              </span>
              <h3 className="mt-1.5 text-xl font-bold text-navy-900">
                Easy Repair Requests
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-slate-600">
                Residents pick their building, choose a category and urgency,
                and add a photo link in seconds.
              </p>
            </div>

            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.35, delay: 0.15 }}
              className="mt-6 rounded-lg border border-stone-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <span className="text-xs font-semibold text-navy-900">
                  Oakwood Residences &bull; Plumbing
                </span>
                <span className="rounded bg-electric-500 px-2.5 py-1 text-[11px] font-medium text-white">
                  Send Request
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {['Low', 'Medium', 'High', 'Urgent'].map((level, idx) => (
                  <motion.span
                    key={level}
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.25, delay: 0.2 + idx * 0.05 }}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                      level === 'High'
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-stone-200 bg-stone-50 text-slate-600'
                    }`}
                  >
                    {level}
                  </motion.span>
                ))}
              </div>
            </motion.div>
          </motion.div>

          {/* 2. Building Management (building list updates in sequence) */}
          <motion.div
            {...cardEntrance(0.06)}
            className="flex flex-col justify-between rounded-xl border border-navy-900 bg-navy-900 p-6 text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-surface lg:col-span-5 sm:p-8"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-medium text-lavender-200">
                  PORTFOLIO
                </span>
                <Building2 className="h-4 w-4 text-electric-400" />
              </div>
              <h3 className="mt-1.5 text-xl font-bold text-white">
                Building Management
              </h3>
              <p className="mt-1.5 text-sm text-slate-300">
                Add buildings, edit details, and link residents using their
                registered email.
              </p>
            </div>

            <div className="mt-6 space-y-2.5">
              {[
                { name: 'Oakwood Residences', count: '14 residents' },
                { name: 'North Building', count: '22 residents' },
              ].map((b, idx) => (
                <motion.div
                  key={b.name}
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: 10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.3, delay: 0.18 + idx * 0.08 }}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-navy-800/80 px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium text-white">{b.name}</span>
                  <span className="font-mono text-[11px] text-lavender-200">
                    {b.count}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* 3. Work Assignment (staff assignment appears) */}
          <motion.div
            {...cardEntrance(0.1)}
            className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-surface lg:col-span-4"
          >
            <div>
              <h3 className="text-base font-bold text-navy-900">
                Work Assignment
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Assign Repair Staff with a due date and helpful notes, or
                reassign anytime.
              </p>
            </div>

            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: -8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.3, delay: 0.22 }}
              className="mt-5 flex items-center justify-between rounded-lg border border-stone-100 bg-stone-50 px-3.5 py-3"
            >
              <div className="flex items-center gap-2.5">
                <UserCheck className="h-4 w-4 text-electric-500" />
                <div>
                  <p className="text-xs font-semibold text-navy-900">
                    Marcus Vance
                  </p>
                  <p className="text-[11px] text-slate-500">Due Tomorrow</p>
                </div>
              </div>
              <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-800">
                Assigned
              </span>
            </motion.div>
          </motion.div>

          {/* 4. Live Progress Tracking (progress indicator fills) */}
          <motion.div
            {...cardEntrance(0.14)}
            className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-surface lg:col-span-4"
          >
            <div>
              <h3 className="text-base font-bold text-navy-900">
                Live Progress Tracking
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Clear status updates from Waiting to Assigned, Being Fixed, and
                Fixed.
              </p>
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                <motion.div
                  initial={shouldReduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ duration: 0.65, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-3/4 origin-left rounded-full bg-electric-500"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-medium">
                <span className="text-slate-400">Waiting</span>
                <span className="text-electric-600">Being Fixed</span>
                <span className="text-slate-400">Fixed</span>
              </div>
            </div>
          </motion.div>

          {/* 5. Resident Feedback (review stars appear sequentially) */}
          <motion.div
            {...cardEntrance(0.18)}
            className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-surface lg:col-span-4"
          >
            <div>
              <h3 className="text-base font-bold text-navy-900">
                Resident Feedback
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Residents rate completed repairs from 1 to 5 stars with Your
                Review.
              </p>
            </div>

            <div className="mt-5 rounded-lg border border-stone-100 bg-stone-50 p-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Fixed
                </span>
                <span className="inline-flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s, idx) => (
                    <motion.span
                      key={s}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 1, scale: 1 }
                          : { opacity: 0, scale: 0.7 }
                      }
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true, amount: 0.5 }}
                      transition={{ duration: 0.2, delay: 0.2 + idx * 0.06 }}
                    >
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    </motion.span>
                  ))}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600">
                &ldquo;Fixed the same afternoon.&rdquo;
              </p>
            </div>
          </motion.div>

          {/* 6. Reports and Overview (chart bars animate into view) */}
          <motion.div
            {...cardEntrance(0.2)}
            className="grid gap-6 rounded-xl border border-stone-200 bg-stone-50 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-surface lg:col-span-12 lg:grid-cols-12 lg:items-center sm:p-8"
          >
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-electric-500">
                <BarChart3 className="h-4 w-4" />
                Reports and Overview
              </div>
              <h3 className="mt-2 text-xl font-bold text-navy-900">
                See what is waiting and what is fixed at a glance.
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Managers get a real-time summary of open requests, active jobs,
                and fixed rates across all buildings.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
              {[
                { label: 'Waiting', count: '4', tone: 'bg-amber-500', pct: 0.35 },
                { label: 'Assigned', count: '7', tone: 'bg-indigo-500', pct: 0.55 },
                { label: 'Being Fixed', count: '5', tone: 'bg-electric-500', pct: 0.42 },
                { label: 'Fixed', count: '28', tone: 'bg-emerald-500', pct: 0.92 },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-stone-200 bg-white p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">
                      {stat.label}
                    </span>
                    <span className={`h-2 w-2 rounded-full ${stat.tone}`} />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold tabular-nums text-navy-900">
                    {stat.count}
                  </p>
                  <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-stone-100">
                    <motion.div
                      initial={
                        shouldReduceMotion ? { scaleX: stat.pct } : { scaleX: 0 }
                      }
                      whileInView={{ scaleX: stat.pct }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{
                        duration: 0.55,
                        delay: 0.15 + idx * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className={`h-full w-full origin-left rounded-full ${stat.tone}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
