import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Clock, MapPin, Wrench } from 'lucide-react';
import { Button } from '../common/Button';

const BASE_REQUESTS = [
  {
    id: 'PC-412',
    title: 'Air conditioning unit humming',
    building: 'North Building · Roof B',
    staff: 'M. Vance',
    status: 'Being Fixed',
    priority: 'Urgent',
    time: '14m ago',
  },
  {
    id: 'PC-409',
    title: 'Kitchen sink pipe dripping',
    building: 'Oakwood · Apt 4B',
    staff: 'R. Patel',
    status: 'Assigned',
    priority: 'High',
    time: '42m ago',
  },
  {
    id: 'PC-406',
    title: 'Front door keypad sticking',
    building: 'Main Entrance',
    staff: 'S. Kim',
    status: 'Fixed',
    priority: 'Medium',
    time: '2h ago',
  },
];

const FILTERS = ['All', 'Urgent', 'Being Fixed'];

/**
 * Editorial Hero with a living Work Board product demonstration.
 */
export function HeroSection() {
  const [filter, setFilter] = useState('All');
  const [liveStage, setLiveStage] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) {
      setLiveStage(2);
      return;
    }

    const enterTimer = setTimeout(() => setLiveStage(1), 900);
    const assignTimer = setTimeout(() => setLiveStage(2), 2700);

    return () => {
      clearTimeout(enterTimer);
      clearTimeout(assignTimer);
    };
  }, [shouldReduceMotion]);

  const incomingRequest =
    liveStage >= 1
      ? [
          {
            id: 'PC-415',
            title: 'Hallway light flickering',
            building: 'Oakwood · Floor 3',
            staff: liveStage >= 2 ? 'M. Vance' : 'Unassigned',
            status: liveStage >= 2 ? 'Assigned' : 'Waiting',
            priority: 'High',
            time: 'Just now',
          },
        ]
      : [];

  const allRequests = [...incomingRequest, ...BASE_REQUESTS];

  const visibleRequests = allRequests.filter((item) => {
    if (filter === 'All') return true;
    if (filter === 'Urgent') return item.priority === 'Urgent';
    return item.status === 'Being Fixed';
  });

  const scrollToWorkflow = () => {
    document
      .getElementById('how-it-works')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="border-b border-stone-200 bg-stone-50 pt-14 pb-20 sm:pt-20 sm:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Stable Left Copy & CTAs */}
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-electric-500">
              Property Maintenance Software
            </p>

            <h1 className="mt-4 text-3xl font-bold leading-[1.12] tracking-[-0.03em] text-navy-900 sm:text-4xl lg:text-[46px]">
              Keep every building repaired, without the chasing.
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-600">
              Residents request repairs in seconds. Managers assign the right
              repair staff. Everyone sees clear progress until the job is fixed.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button to="/get-started" variant="primary" size="lg">
                Create Resident account
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                onClick={scrollToWorkflow}
                variant="outline-light"
                size="lg"
              >
                See how it works
              </Button>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-stone-200 pt-6">
              <div>
                <p className="font-display text-xl font-bold text-navy-900">
                  30 sec
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  To request a repair
                </p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-navy-900">
                  1 place
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  For every building
                </p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-navy-900">
                  Live
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Progress updates
                </p>
              </div>
            </div>
          </div>

          {/* Right: Living Work Board Preview */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-surface">
              <div className="flex items-center justify-between bg-navy-900 px-4 py-3 text-white">
                <span className="text-xs font-semibold">
                  PropertyCare · Work Board
                </span>
                <span className="font-mono text-[11px] text-slate-300">
                  Oakwood &amp; North Building
                </span>
              </div>

              {/* Subtle 2px progress indicator */}
              <div className="h-0.5 w-full bg-stone-200">
                <motion.div
                  initial={shouldReduceMotion ? { scaleX: 1 } : { scaleX: 0.35 }}
                  animate={{
                    scaleX: liveStage === 0 ? 0.35 : liveStage === 1 ? 0.68 : 1,
                  }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full origin-left bg-electric-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 bg-stone-50/70 px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  {FILTERS.map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFilter(tab)}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        filter === tab
                          ? 'bg-navy-900 text-white'
                          : 'text-slate-600 hover:bg-stone-200/70 hover:text-navy-900'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {visibleRequests.length} requests
                </span>
              </div>

              <div className="divide-y divide-stone-100">
                <AnimatePresence initial={false}>
                  {visibleRequests.map((item) => (
                    <motion.div
                      key={item.id}
                      layout={!shouldReduceMotion}
                      initial={
                        shouldReduceMotion
                          ? { opacity: 1 }
                          : { opacity: 0, y: -8 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        shouldReduceMotion
                          ? { opacity: 1 }
                          : { opacity: 0, y: -6 }
                      }
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-center justify-between gap-4 px-4 py-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-medium text-electric-500">
                            {item.id}
                          </span>
                          <p className="truncate text-sm font-semibold text-navy-900">
                            {item.title}
                          </p>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            {item.building}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Wrench className="h-3 w-3 text-slate-400" />
                            {item.staff}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <motion.span
                          key={item.status}
                          initial={
                            shouldReduceMotion ? { opacity: 1 } : { opacity: 0.6, scale: 0.96 }
                          }
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.22 }}
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                            item.status === 'Fixed'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : item.status === 'Being Fixed'
                              ? 'border-blue-200 bg-blue-50 text-electric-600'
                              : item.status === 'Assigned'
                              ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {item.status}
                        </motion.span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                          <Clock className="h-2.5 w-2.5" />
                          {item.time}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between border-t border-stone-100 bg-stone-50 px-4 py-2.5 text-xs text-slate-500">
                <span>Live status shared with residents</span>
                <span className="inline-flex items-center gap-1 font-medium text-navy-900">
                  <CheckCircle2 className="h-3.5 w-3.5 text-electric-500" />
                  Up to date
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
