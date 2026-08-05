import React, { useEffect, useState, useRef } from 'react';
import { useInView, useReducedMotion } from 'motion/react';

interface AnimatedCounterProps {
  value: string | number;
  className?: string;
  duration?: number;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  className = '',
  duration = 1.2
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-20px' });
  const shouldReduceMotion = useReducedMotion();

  const valStr = String(value);
  // Match prefix, raw numeric portion, and suffix
  const match = valStr.match(/^([^0-9.-]*)([0-9,.]+)(.*)$/);

  if (!match || shouldReduceMotion) {
    return <span ref={ref} className={className}>{valStr}</span>;
  }

  const [, prefix, rawNumStr, suffix] = match;
  const hasComma = rawNumStr.includes(',');
  const cleanNumStr = rawNumStr.replace(/,/g, '');
  const targetNum = parseFloat(cleanNumStr);

  if (isNaN(targetNum)) {
    return <span ref={ref} className={className}>{valStr}</span>;
  }

  const decimalPlaces = cleanNumStr.includes('.') ? cleanNumStr.split('.')[1].length : 0;

  const [currentVal, setCurrentVal] = useState(0);

  useEffect(() => {
    if (!isInView) return;

    let startTime: number | null = null;
    let animationFrameId: number;

    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1);

      // easeOutCubic
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const val = targetNum * easeProgress;
      setCurrentVal(val);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      }
    };

    animationFrameId = requestAnimationFrame(step);

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isInView, targetNum, duration]);

  const formattedNum = (isInView ? currentVal : 0).toFixed(decimalPlaces);
  const numToDisplay = hasComma
    ? parseFloat(formattedNum).toLocaleString('en-US', { minimumFractionDigits: decimalPlaces, maximumFractionDigits: decimalPlaces })
    : formattedNum;

  return (
    <span ref={ref} className={className}>
      {prefix}{numToDisplay}{suffix}
    </span>
  );
};
