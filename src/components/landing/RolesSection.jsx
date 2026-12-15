import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from 'framer-motion';
import {
  Building,
  CheckCircle2,
  Home,
  MapPin,
  PlusCircle,
  UserCheck,
  Wrench,
} from 'lucide-react';

const ROLES = [
  {
    id: 'resident',
    loginRole: 'tenant',
    label: 'Resident',
    tagline: 'Simple requests & updates',
    icon: Home,
    headline: 'Request repairs and see real progress.',
    description:
      'No more guessing if your message was seen. Request a repair for your building, see when staff are assigned, and leave Your Review once it is fixed.',
    points: [
      'Pick your building and describe the problem in seconds',
      'Track status from Waiting to Being Fixed to Fixed',
      'Rate the completed repair with Your Review',
    ],
    preview: {
      title: 'My Home · Resident Portal',
      badge: 'Being Fixed',
      badgeClass: 'border-blue-200 bg-blue-50 text-electric-600',
      rows: [
        { left: 'PC-409 · Kitchen sink dripping', right: 'Being Fixed' },
        { left: 'Oakwood Residences · Unit 4B', right: 'Marcus Vance' },
      ],
      footerIcon: PlusCircle,
      footerText: 'Request a Repair',
    },
  },
  {
    id: 'manager',
    loginRole: 'manager',
    label: 'Manager',
    tagline: 'Buildings, staff & reports',
    icon: Building,
    headline: 'Run all your buildings from one calm workspace.',
    description:
      'Add buildings, invite registered residents, add repair staff accounts, and assign work with due dates without juggling spreadsheets.',
    points: [
      'Manage buildings and resident memberships',
      'Add repair staff and balance daily workloads',
      'Assign work and review simple building reports',
    ],
    preview: {
      title: 'Work Board · Manager Workspace',
      badge: '1 Waiting',
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
      rows: [
        { left: 'Oakwood Residences', right: '14 residents' },
        { left: 'North Building', right: '22 residents' },
      ],
      footerIcon: UserCheck,
      footerText: 'Assign Repair Staff',
    },
  },
  {
    id: 'staff',
    loginRole: 'worker',
    label: 'Repair Staff',
    tagline: 'Clear daily jobs on site',
    icon: Wrench,
    headline: 'Clear job briefs without extra paperwork.',
    description:
      'See only the jobs assigned to you, check the building address and resident contact details, add work notes, and mark jobs Fixed on site.',
    points: [
      "View Today's Jobs and due dates at a glance",
      'Tap Start Job to update progress to Being Fixed',
      'Add work notes and confirm when the repair is Fixed',
    ],
    preview: {
      title: "Today's Jobs · Repair Staff",
      badge: 'Assigned',
      badgeClass: 'border-indigo-200 bg-indigo-50 text-indigo-800',
      rows: [
        { left: 'PC-409 · Kitchen sink dripping', right: 'Due Today' },
        { left: 'Access: Master key at desk', right: 'Start Job' },
      ],
      footerIcon: MapPin,
      footerText: 'Oakwood Residences · Unit 4B',
    },
  },
];

const workspaceVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.2,
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.04,
    },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.14 },
  },
};

const rowVariants = {
  hidden: { opacity: 0, x: -6 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
  },
};

/**
 * Interactive split-screen role transformation with animated workspace previews.
 */
export function RolesSection() {
  const [activeId, setActiveId] = useState('resident');
  const shouldReduceMotion = useReducedMotion();
  const activeRole = ROLES.find((r) => r.id === activeId) || ROLES[0];
  const FooterIcon = activeRole.preview.footerIcon;

  return (
    <section
      id="roles"
      className="scroll-mt-20 bg-stone-50 py-16 text-navy-900 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-electric-500">
            Who it is for
          </p>
          <h2 className="mt-2.5 text-2xl font-bold tracking-[-0.025em] text-navy-900 sm:text-3xl lg:text-4xl">
            Built for everyone involved in a building.
          </h2>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left: Manual Role Selectors */}
          <LayoutGroup>
            <div
              role="tablist"
              aria-label="Choose a role"
              className="flex flex-col gap-2.5 lg:col-span-4"
            >
              {ROLES.map((role) => {
                const Icon = role.icon;
                const selected = role.id === activeId;
                return (
                  <button
                    key={role.id}
                    role="tab"
                    aria-selected={selected}
                    type="button"
                    onClick={() => setActiveId(role.id)}
                    className={`relative flex cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-4 text-left transition-colors ${
                      selected
                        ? 'border-navy-900 text-white'
                        : 'border-stone-200 bg-white text-navy-900 hover:bg-stone-100/70'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="active-role-pill"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                        }
                        className="absolute inset-0 rounded-xl bg-navy-900"
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-4 w-4 shrink-0 ${
                        selected ? 'text-electric-400' : 'text-slate-500'
                      }`}
                    />
                    <div className="relative z-10 min-w-0">
                      <span className="block text-sm font-semibold">
                        {role.label}
                      </span>
                      <span
                        className={`block text-[11px] ${
                          selected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {role.tagline}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>

          {/* Right: Workspace Transformation */}
          <div className="min-h-[395px] overflow-hidden rounded-xl border border-stone-200 bg-white p-7 shadow-surface lg:col-span-8 sm:p-9">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeRole.id}
                variants={shouldReduceMotion ? undefined : workspaceVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-electric-500">
                  {activeRole.label} Workspace
                </p>
                <h3 className="mt-2 text-xl font-bold text-navy-900 sm:text-2xl">
                  {activeRole.headline}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {activeRole.description}
                </p>

                <ul className="mt-6 space-y-3 border-t border-stone-100 pt-5">
                  {activeRole.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-center gap-2.5 text-sm font-medium text-navy-900"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-electric-500" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                {/* Animated Mini Workspace Preview */}
                <div className="mt-7 rounded-xl border border-stone-200 bg-stone-50 p-4">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
                    <span className="text-xs font-semibold text-navy-900">
                      {activeRole.preview.title}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${activeRole.preview.badgeClass}`}
                    >
                      {activeRole.preview.badge}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    {activeRole.preview.rows.map((row) => (
                      <motion.div
                        key={row.left}
                        variants={shouldReduceMotion ? undefined : rowVariants}
                        className="flex items-center justify-between rounded-lg border border-stone-100 bg-white px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-navy-900">
                          {row.left}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {row.right}
                        </span>
                      </motion.div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 text-xs font-semibold text-electric-500">
                    <span className="inline-flex items-center gap-1.5">
                      <FooterIcon className="h-3.5 w-3.5" />
                      <span>{activeRole.preview.footerText}</span>
                    </span>
                    <Link
                      to={`/login?role=${activeRole.loginRole}`}
                      className="hover:underline"
                    >
                      {activeRole.label} Sign In &rarr;
                    </Link>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
