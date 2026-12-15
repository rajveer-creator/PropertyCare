import { cn } from '../../utils/cn';

/**
 * Pill badge for status indicators, tags, and section eyebrows.
 */
export function Badge({ children, icon: Icon, className = '' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium',
        'bg-lavender-300/10 text-lavender-300 border border-lavender-300/20',
        className
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5 text-electric-400" />}
      {children}
    </span>
  );
}
