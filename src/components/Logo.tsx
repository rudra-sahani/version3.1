import React from 'react';

interface LogoProps {
  size?: number;
  className?: string;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 32,
  className = '',
  showWordmark = false,
  wordmarkClassName = ''
}) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* SVG Icon Container */}
      <div 
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-[0_2px_8px_rgba(81,226,245,0.2)]"
        >
          <defs>
            {/* Hexagon Border Gradient */}
            <linearGradient id="veriHexGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#51E2F5" />
              <stop offset="50%" stopColor="#38C1E8" />
              <stop offset="100%" stopColor="#132238" />
            </linearGradient>

            {/* Abstract V Gradient */}
            <linearGradient id="veriVGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9DF9EF" />
              <stop offset="100%" stopColor="#51E2F5" />
            </linearGradient>

            {/* Subtle Glow Filter */}
            <filter id="subtleGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="1.5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* 1. Outer Hexagonal Outline */}
          <polygon
            points="50,8 88,29 88,71 50,92 12,71 12,29"
            stroke="url(#veriHexGradient)"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />

          {/* 2. Three Connected Evidence Nodes (Triangle Network) */}
          {/* Connection Lines between nodes */}
          <line x1="50" y1="31" x2="36" y2="52" stroke="#51E2F5" strokeWidth="2.5" strokeOpacity="0.85" />
          <line x1="50" y1="31" x2="64" y2="52" stroke="#51E2F5" strokeWidth="2.5" strokeOpacity="0.85" />
          <line x1="36" y1="52" x2="64" y2="52" stroke="#51E2F5" strokeWidth="2.5" strokeOpacity="0.85" />

          {/* Node 1: Top Node (Cyan) */}
          <circle cx="50" cy="31" r="5.5" fill="#51E2F5" />
          
          {/* Node 2: Bottom-Left Node */}
          <circle cx="36" cy="52" r="5" fill="var(--color-text-primary)" />

          {/* Node 3: Bottom-Right Node */}
          <circle cx="64" cy="52" r="5" fill="var(--color-text-primary)" />

          {/* 3. Abstract "V" - Chevron integrated into lower hexagon */}
          <path
            d="M 32,60 L 50,82 L 68,60"
            stroke="url(#veriVGradient)"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#subtleGlow)"
          />
        </svg>
      </div>

      {/* Wordmark */}
      {showWordmark && (
        <div className={`flex items-center gap-2 ${wordmarkClassName}`}>
          <span className="font-extrabold text-base tracking-tight text-[var(--color-text-primary)] font-display">
            VeriReview
          </span>
          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#51E2F5]/10 text-[#51E2F5] border border-[#51E2F5]/30 tracking-wide font-mono">
            AI
          </span>
        </div>
      )}
    </div>
  );
};
