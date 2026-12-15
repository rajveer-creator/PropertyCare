import { cn } from '../../utils/cn';

/**
 * Custom architectural wordmark & geometric monogram for PropertyCare.
 */
export function BrandMark({ tone = 'dark', className = '' }) {
  const textColor = tone === 'light' ? 'text-navy-900' : 'text-white';
  const strokeColor = tone === 'light' ? '#0A1020' : '#FFFFFF';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="25"
          height="25"
          rx="6"
          stroke={strokeColor}
          strokeOpacity="0.18"
          strokeWidth="1.25"
        />
        <path
          d="M7.5 14L14 8.5L20.5 14V20H16.2V15.5H11.8V20H7.5V14Z"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="20.5" cy="8.5" r="2.2" fill="#2563EB" />
      </svg>
      <span
        className={cn(
          'font-display text-[17px] font-bold tracking-[-0.03em]',
          textColor
        )}
      >
        PropertyCare
      </span>
    </span>
  );
}
