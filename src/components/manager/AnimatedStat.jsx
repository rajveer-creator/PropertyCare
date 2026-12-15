import { useEffect, useState } from 'react';

/**
 * Clean metric card with subtle count-up.
 */
export function AnimatedStat({
  label,
  value = 0,
  hint,
  icon: Icon,
  accent = 'default',
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    if (target === 0) {
      setDisplayValue(0);
      return;
    }

    const duration = 380;
    const start = performance.now();
    let frameId;

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  const isDark = accent === 'navy';

  return (
    <div
      className={`rounded-xl border p-5 ${
        isDark
          ? 'border-navy-900 bg-navy-900 text-white'
          : 'border-stone-200 bg-white text-navy-900'
      }`}
    >
      <div className="flex items-center justify-between">
        <span
          className={`text-xs font-medium ${
            isDark ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          {label}
        </span>
        {Icon && (
          <Icon
            className={`h-4 w-4 ${
              isDark ? 'text-electric-400' : 'text-slate-400'
            }`}
          />
        )}
      </div>

      <p className="mt-3 font-display text-3xl font-bold tabular-nums tracking-tight">
        {displayValue}
      </p>
      {hint && (
        <p
          className={`mt-1 text-xs ${
            isDark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {hint}
        </p>
      )}
    </div>
  );
}
