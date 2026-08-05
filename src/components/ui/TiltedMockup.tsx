import React from 'react';

export interface TiltedMockupProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  className?: string;
}

export const TiltedMockup: React.FC<TiltedMockupProps> = ({
  children,
  className = '',
  ...props
}) => {
  return (
    <div className={`[perspective:1000px] ${className}`} {...props}>
      <div
        className="[transform-style:preserve-3d] [transform:rotateX(8deg)_rotateY(-10deg)] hover:[transform:rotateX(2deg)_rotateY(-2deg)] transition-transform shadow-2xl rounded-2xl overflow-hidden"
        style={{
          boxShadow: 'var(--shadow-xl, 0 20px 25px -5px rgba(0, 0, 0, 0.65))',
          transitionDuration: 'var(--duration-slow, 350ms)',
          transitionTimingFunction: 'var(--ease-out-expo, cubic-bezier(0.16, 1, 0.3, 1))'
        }}
      >
        {children}
      </div>
    </div>
  );
};
