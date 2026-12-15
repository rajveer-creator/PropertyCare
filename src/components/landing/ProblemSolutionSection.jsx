import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  MessageSquare,
  PhoneMissed,
  Star,
  UserCheck,
  Wrench,
} from 'lucide-react';

const STORY_SCENES = [
  {
    id: 'lost-messages',
    step: '01',
    label: 'The Problem',
    title: 'Lost messages and missed calls.',
    detail:
      'Requests arrive across texts, voicemails, and hallway chats. Before anyone logs them, details are forgotten.',
  },
  {
    id: 'recorded',
    step: '02',
    label: 'Request Recorded',
    title: 'A repair request gets recorded.',
    detail:
      'The resident picks their building, describes the leak, and sends it in 30 seconds. It lands with a clear Waiting status.',
  },
  {
    id: 'assigned',
    step: '03',
    label: 'Work Assigned',
    title: 'Manager assigns repair staff and progress becomes visible.',
    detail:
      'The manager picks an available technician with a due date. Everyone sees the request move from Assigned to Being Fixed.',
  },
  {
    id: 'completed',
    step: '04',
    label: 'Fixed & Reviewed',
    title: 'Repair gets completed and resident leaves a review.',
    detail:
      'Repair staff mark the job Fixed with work notes, and the resident rates the service with Your Review.',
  },
];

const sceneContainerVariants = {
  hidden: { opacity: 0, y: 8, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.24,
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.05,
    },
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.985,
    transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] },
  },
};

const sceneItemVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
};

/**
 * Deterministic scroll-synced Problem-to-Solution storytelling section.
 */
export function ProblemSolutionSection() {
  const railRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: railRef,
    offset: ['start 55%', 'end 55%'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (latest < 0.25) {
      setActiveIndex(0);
    } else if (latest < 0.52) {
      setActiveIndex(1);
    } else if (latest < 0.78) {
      setActiveIndex(2);
    } else {
      setActiveIndex(3);
    }
  });

  return (
    <section
      id="problem-solution"
      className="scroll-mt-20 bg-white py-16 text-navy-900 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-electric-500">
            Why PropertyCare
          </p>
          <h2 className="mt-2.5 text-2xl font-bold tracking-[-0.025em] text-navy-900 sm:text-3xl lg:text-4xl">
            One continuous story from a broken pipe to a confirmed fix.
          </h2>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left: Continuous Narrative Rail */}
          <div
            ref={railRef}
            className="relative border-l-2 border-stone-200 pl-6 lg:col-span-6 lg:pl-8"
          >
            <div className="space-y-8 lg:space-y-14">
              {STORY_SCENES.map((scene, idx) => {
                const isActive = idx === activeIndex;
                const isPast = idx < activeIndex;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`relative block w-full cursor-pointer text-left transition-opacity duration-200 ${
                      isActive
                        ? 'opacity-100'
                        : isPast
                        ? 'opacity-65 hover:opacity-90'
                        : 'opacity-50 hover:opacity-85'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute top-1.5 -left-[31px] h-3 w-3 rounded-full border-2 transition-colors duration-200 lg:-left-[39px] ${
                        isActive
                          ? 'border-electric-500 bg-electric-500'
                          : isPast
                          ? 'border-navy-900 bg-navy-900'
                          : 'border-stone-300 bg-white'
                      }`}
                    />

                    <div className="flex items-center gap-2.5">
                      <span
                        className={`font-mono text-xs font-semibold ${
                          isActive ? 'text-electric-500' : 'text-slate-400'
                        }`}
                      >
                        {scene.step}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {scene.label}
                      </span>
                    </div>

                    <h3 className="mt-1.5 text-lg font-bold text-navy-900 sm:text-xl">
                      {scene.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {scene.detail}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Sticky Visual Stage */}
          <div className="lg:sticky lg:top-24 lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50 p-6 shadow-surface sm:p-8">
              <div className="mb-6 flex items-center justify-between border-b border-stone-200 pb-4">
                <span className="font-mono text-xs font-medium text-slate-500">
                  Scene {STORY_SCENES[activeIndex].step} of 04
                </span>
                <div className="flex items-center gap-1.5">
                  {STORY_SCENES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Show scene ${s.step}`}
                      className={`h-2 cursor-pointer rounded-full transition-all duration-200 ${
                        idx === activeIndex
                          ? 'w-6 bg-electric-500'
                          : 'w-2 bg-stone-300 hover:bg-stone-400'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="min-h-[250px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={STORY_SCENES[activeIndex].id}
                    variants={shouldReduceMotion ? undefined : sceneContainerVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                  >
                    {activeIndex === 0 && (
                      <div className="space-y-3.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
                          Before PropertyCare
                        </p>
                        <motion.div
                          variants={shouldReduceMotion ? undefined : sceneItemVariants}
                          className="flex items-start gap-3 rounded-lg border border-rose-200 bg-white p-4"
                        >
                          <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                          <div>
                            <p className="text-sm font-medium text-navy-900">
                              &ldquo;Hi, the kitchen sink in 4B is still leaking.&rdquo;
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-rose-600">
                              Sent 3 days ago · Buried in chat
                            </p>
                          </div>
                        </motion.div>
                        <motion.div
                          variants={shouldReduceMotion ? undefined : sceneItemVariants}
                          className="flex items-start gap-3 rounded-lg border border-rose-200 bg-white p-4"
                        >
                          <PhoneMissed className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                          <div>
                            <p className="text-sm font-medium text-navy-900">
                              Missed call from Resident · Unit 2A
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-rose-600">
                              Yesterday · No repair record
                            </p>
                          </div>
                        </motion.div>
                      </div>
                    )}

                    {activeIndex === 1 && (
                      <div className="rounded-lg border border-stone-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-electric-500">
                            PC-409
                          </span>
                          <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                            Waiting
                          </span>
                        </div>
                        <motion.h4
                          variants={shouldReduceMotion ? undefined : sceneItemVariants}
                          className="mt-3 text-base font-bold text-navy-900"
                        >
                          Kitchen sink pipe dripping
                        </motion.h4>
                        <motion.p
                          variants={shouldReduceMotion ? undefined : sceneItemVariants}
                          className="mt-1 text-xs text-slate-500"
                        >
                          Oakwood Residences · Unit 4B &bull; Plumbing · High
                        </motion.p>
                        <motion.div
                          variants={shouldReduceMotion ? undefined : sceneItemVariants}
                          className="mt-5 flex items-center gap-2 rounded-lg border border-stone-100 bg-stone-50 px-3.5 py-2.5 text-xs text-slate-600"
                        >
                          <Camera className="h-4 w-4 text-electric-500" />
                          <span>Photo attached by Resident · Recorded</span>
                        </motion.div>
                      </div>
                    )}

                    {activeIndex === 2 && (
                      <div className="rounded-lg border border-stone-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-electric-500">
                            PC-409
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-electric-600">
                            <Wrench className="h-3 w-3" />
                            Being Fixed
                          </span>
                        </div>
                        <h4 className="mt-3 text-base font-bold text-navy-900">
                          Kitchen sink pipe dripping
                        </h4>

                        <motion.div
                          variants={shouldReduceMotion ? undefined : sceneItemVariants}
                          className="mt-4 flex items-center justify-between rounded-lg border border-stone-100 bg-stone-50 px-3.5 py-2.5 text-xs"
                        >
                          <span className="inline-flex items-center gap-2 font-semibold text-navy-900">
                            <UserCheck className="h-4 w-4 text-electric-500" />
                            Marcus Vance (Repair Staff)
                          </span>
                          <span className="font-mono text-[11px] text-slate-500">
                            Due Today
                          </span>
                        </motion.div>

                        <motion.div
                          variants={shouldReduceMotion ? undefined : sceneItemVariants}
                          className="mt-4 grid grid-cols-4 gap-2"
                        >
                          {['Waiting', 'Assigned', 'Being Fixed', 'Fixed'].map(
                            (stage, i) => (
                              <div
                                key={stage}
                                className={`rounded-md border px-2 py-1.5 text-center text-[11px] font-medium ${
                                  i <= 2
                                    ? 'border-electric-500/30 bg-blue-50 text-navy-900'
                                    : 'border-stone-200 bg-stone-50 text-slate-400'
                                }`}
                              >
                                {stage}
                              </div>
                            )
                          )}
                        </motion.div>
                      </div>
                    )}

                    {activeIndex === 3 && (
                      <div className="rounded-lg border border-emerald-200 bg-white p-5">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            Fixed
                          </span>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className="h-4 w-4 fill-amber-400 text-amber-400"
                              />
                            ))}
                          </div>
                        </div>
                        <h4 className="mt-3 text-base font-bold text-navy-900">
                          PC-409 · Kitchen sink pipe dripping
                        </h4>
                        <motion.p
                          variants={shouldReduceMotion ? undefined : sceneItemVariants}
                          className="mt-3 rounded-lg bg-stone-50 p-3.5 text-sm italic text-slate-700"
                        >
                          &ldquo;Fixed the same afternoon. Clean and polite.&rdquo;
                        </motion.p>
                        <motion.p
                          variants={shouldReduceMotion ? undefined : sceneItemVariants}
                          className="mt-2.5 text-xs font-medium text-slate-500"
                        >
                          Your Review · Aarav S. (Resident)
                        </motion.p>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
