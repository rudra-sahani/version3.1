import React from 'react';
import { motion } from 'motion/react';

export interface LoopIconProps {
  className?: string;
}

export const LoopIcon: React.FC<LoopIconProps> = ({ className = '' }) => {
  const lineYs = [20, 28, 36];
  return (
    <svg viewBox="0 0 48 56" width={40} height={48} className={className} fill="none">
      <rect x="6" y="4" width="36" height="48" rx="5" stroke="var(--color-brand-primary)" strokeWidth="2.5" />
      {lineYs.map((y, i) => (
        <motion.line
          key={y}
          x1="13" y1={y} x2="35" y2={y}
          stroke="var(--color-brand-primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ transformOrigin: '13px 0px' }}
          animate={{ scaleX: [0, 1, 1, 0] }}
          transition={{
            duration: 3.6,
            delay: i * 0.3,
            times: [0, 0.25, 0.8, 1],
            repeat: Infinity,
            repeatDelay: 0.4,
            ease: [0.16, 1, 0.3, 1],
          }}
        />
      ))}
      <motion.path
        d="M14 44 L20 50 L36 32"
        stroke="var(--color-brand-primary)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        animate={{ opacity: [0, 0, 1, 1, 0] }}
        transition={{
          duration: 3.6,
          delay: 0.9,
          times: [0, 0.1, 0.3, 0.85, 1],
          repeat: Infinity,
          repeatDelay: 0.4,
          ease: [0.16, 1, 0.3, 1],
        }}
      />
    </svg>
  );
};

export default LoopIcon;

