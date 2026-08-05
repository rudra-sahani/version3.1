import React from 'react';
import { motion } from 'motion/react';

export interface AgentPipelineProps {
  className?: string;
}

export const AgentPipeline: React.FC<AgentPipelineProps> = ({ className = '' }) => {
  const nodeX = [20, 85, 150, 215, 280];
  return (
    <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
      <svg viewBox="0 0 300 40" width={260} height={36} fill="none">
        <line x1="20" y1="20" x2="280" y2="20" stroke="var(--color-border-strong)" strokeWidth="2" />
        <motion.circle
          r="5"
          fill="var(--color-brand-primary)"
          cy="20"
          animate={{ cx: nodeX }}
          transition={{
            duration: 3.2,
            times: [0, 0.25, 0.5, 0.75, 1],
            repeat: Infinity,
            ease: 'easeInOut',
            repeatDelay: 0.5,
          }}
        />
        {nodeX.map((cx, i) => (
          <motion.circle
            key={cx}
            cx={cx}
            cy="20"
            r="7"
            fill="var(--color-bg-app)"
            stroke="var(--color-brand-primary)"
            strokeWidth="2"
            style={{ transformOrigin: `${cx}px 20px` }}
            animate={{ scale: [1, 1.35, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 3.2, delay: i * 0.65, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
      </svg>
      <span className="text-[10px] font-mono uppercase tracking-wide text-[var(--color-text-muted)]">
        5-Agent Pipeline · Live
      </span>
    </div>
  );
};

export default AgentPipeline;
