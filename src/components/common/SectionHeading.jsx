import { cn } from '../../utils/cn';

/**
 * Consistent section header with optional eyebrow and subtitle.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
  className = '',
}) {
  return (
    <div
      className={cn(
        'max-w-2xl',
        align === 'center' ? 'mx-auto text-center' : 'text-left',
        className
      )}
    >
      {eyebrow && (
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-lavender-300">
          {eyebrow}
        </p>
      )}
      <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-base leading-relaxed text-slate-300">
          {description}
        </p>
      )}
    </div>
  );
}
