import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

const VARIANTS = {
  primary:
    'bg-electric-500 text-white hover:bg-electric-600 shadow-sm shadow-electric-500/20',
  light:
    'bg-stone-50 text-navy-900 hover:bg-white shadow-sm',
  dark:
    'bg-navy-900 text-white hover:bg-navy-800 shadow-sm',
  'outline-dark':
    'border border-white/15 text-white hover:border-white/30 hover:bg-white/5',
  'outline-light':
    'border border-navy-900/15 text-navy-900 hover:border-navy-900/35 hover:bg-navy-900/5',
  ghost:
    'text-slate-300 hover:text-white hover:bg-white/5',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-sm',
};

/**
 * Reusable button supporting both native button actions and React Router links.
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  href,
  className = '',
  ...props
}) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium tracking-[-0.01em] transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-400',
    VARIANTS[variant],
    SIZES[size],
    className
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }

  return (
    <motion.button
      whileTap={{ scale: 0.985 }}
      className={classes}
      {...props}
    >
      {children}
    </motion.button>
  );
}
