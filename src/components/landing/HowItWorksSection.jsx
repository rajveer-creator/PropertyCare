import { useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'framer-motion';
import { Camera, CheckCircle2, Star, UserCheck, Wrench } from 'lucide-react';

const JOURNEY_STEPS = [
  {
    number: '01',
    title: 'Request a Repair',
    description:
      'Resident selects their building, describes the problem, and sends it in seconds.',
    icon: Camera,
    statusLabel: 'Waiting',
    previewTitle: 'Oakwood Residences · Unit 4B',
    previewSummary: 'Bathroom tap dripping steadily · Plumbing · High',
    previewFooter: 'Submitted by Resident · Ready for Manager',
  },
  {
    number: '02',
    title: 'Manager Assigns Work',
    description:
      'Manager picks available repair staff, sets a due date, and adds helpful notes.',
    icon: UserCheck,
    statusLabel: 'Assigned',
    previewTitle: 'Assigned to Marcus Vance (Repair Staff)',
    previewSummary: 'Due Tomorrow · Note: Master key at front desk.',
    previewFooter: 'Added to Work Board and Repair Staff queue',
  },
  {
    number: '03',
    title: 'Repair Gets Completed',
    description:
      'Staff update progress to Being Fixed, mark it Fixed, and the resident leaves a review.',
    icon: CheckCircle2,
    statusLabel: 'Fixed',
    previewTitle: 'Job marked Fixed · Resident notified',
    previewSummary: 'Work note: Replaced cartridge and checked seal.',
    previewFooter: 'Your Review: 5 / 5 stars',
  },
];

const previewContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const previewItemVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
};

/**
 * Scroll-linked 3-step connected workflow journey with sequential preview motion.
 */
export function HowItWorksSection() {
  const sectionRef = useRef(null);
  const [activeStep, setActiveStep] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 65%', 'end 65%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (latest < 0.33) {
      setActiveStep(0);
    } else if (latest < 0.67) {
      setActiveStep(1);
    } else {
      setActiveStep(2);
    }
  });

  const currentStep = JOURNEY_STEPS[activeStep] || JOURNEY_STEPS[0];

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="scroll-mt-20 bg-navy-900 py-16 text-white sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-lavender-200">
              How it works
            </p>
            <h2 className="mt-2.5 text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl lg:text-4xl">
              One connected workflow from request to fixed.
            </h2>
          </div>
          <p className="max-w-sm text-sm text-slate-300">
            As you scroll, follow how each step hands off cleanly to the next.
          </p>
        </div>

        {/* Connected Horizontal Track */}
        <div className="relative mt-10">
          <div
            aria-hidden="true"
            className="absolute top-6 right-[16%] left-[16%] hidden h-0.5 overflow-hidden rounded-full bg-white/10 lg:block"
          >
            <motion.div
              className="h-full origin-left bg-electric-400"
              style={
                shouldReduceMotion
                  ? { scaleX: 1 }
                  : { scaleX: smoothProgress }
              }
            />
          </div>

          <div className="relative grid gap-5 lg:grid-cols-3 lg:gap-7">
            {JOURNEY_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = idx === activeStep;
              const isDone = idx < activeStep;
              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className={`relative flex cursor-pointer flex-col justify-between rounded-xl border p-6 text-left transition-all duration-200 ${
                    isActive
                      ? 'border-electric-400 bg-navy-800 opacity-100 shadow-[0_0_24px_-6px_rgba(59,130,246,0.35)]'
                      : 'border-white/12 bg-navy-800/55 opacity-80 hover:border-white/25 hover:opacity-95'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div
                        className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-xl border transition-colors duration-200 ${
                          isActive
                            ? 'border-electric-400 bg-electric-500 text-white'
                            : isDone
                            ? 'border-electric-400/50 bg-navy-900 text-electric-400'
                            : 'border-white/15 bg-navy-900 text-slate-300'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-medium text-slate-400">
                        STEP {step.number}
                      </span>
                    </div>

                    <h3 className="mt-5 text-lg font-bold text-white">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {step.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3">
                    <span className="font-mono text-xs text-lavender-200">
                      Status: {step.statusLabel}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full transition-opacity ${
                        isActive ? 'bg-electric-400 opacity-100' : 'opacity-0'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sequential Preview Stage */}
        <div className="mt-6 min-h-[124px] rounded-xl border border-white/12 bg-navy-950/75 p-6 sm:p-7">
          <motion.div
            key={currentStep.number}
            variants={shouldReduceMotion ? undefined : previewContainerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col justify-between gap-5 md:flex-row md:items-center"
          >
            <div>
              <motion.div
                variants={shouldReduceMotion ? undefined : previewItemVariants}
                className="flex items-center gap-2.5"
              >
                <span className="font-mono text-xs font-semibold text-electric-400">
                  STEP {currentStep.number} PREVIEW
                </span>
                <span className="rounded-md bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-lavender-200">
                  {currentStep.statusLabel}
                </span>
              </motion.div>

              <motion.h4
                variants={shouldReduceMotion ? undefined : previewItemVariants}
                className="mt-2 text-base font-bold text-white sm:text-lg"
              >
                {currentStep.previewTitle}
              </motion.h4>

              <motion.p
                variants={shouldReduceMotion ? undefined : previewItemVariants}
                className="mt-1 text-sm text-slate-300"
              >
                {currentStep.previewSummary}
              </motion.p>
            </div>

            <motion.div
              variants={shouldReduceMotion ? undefined : previewItemVariants}
              className="flex shrink-0 items-center gap-2 rounded-lg border border-white/10 bg-navy-900 px-4 py-3 text-xs text-slate-200"
            >
              {activeStep === 2 ? (
                <span className="inline-flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {currentStep.previewFooter}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5 text-electric-400" />
                  {currentStep.previewFooter}
                </span>
              )}
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
