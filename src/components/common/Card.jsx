import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';

/**
 * Glassmorphic surface card with subtle hover elevation.
 */
export function Card({ children, className = '', delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, delay }}
      className={cn(
        'glass-panel rounded-2xl p-6 transition-colors duration-300 hover:border-lavender-300/30',
        className
      )}
    >
      {children}
    </motion.div>
  );
}
