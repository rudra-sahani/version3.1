import React from 'react';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => {
  return (
    <div
      className={`relative overflow-hidden bg-[#182842]/70 border border-[#A28089]/10 rounded-lg before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-gradient-to-r before:from-transparent before:via-[#51E2F5]/10 before:to-transparent ${className}`}
    />
  );
};

export const CardSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="bg-[#131F33]/90 border border-[#A28089]/20 rounded-xl p-5 space-y-3 backdrop-blur-sm">
    <Skeleton className="h-5 w-1/3" />
    <Skeleton className="h-3 w-3/4" />
    <div className="space-y-2 pt-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-8 w-full" />
      ))}
    </div>
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({ rows = 5, columns = 4 }) => (
  <div className="bg-[#0E1626]/90 border border-[#A28089]/20 rounded-xl p-4 space-y-3 w-full backdrop-blur-sm">
    <div className="flex items-center justify-between pb-2 border-b border-[#A28089]/20">
      <Skeleton className="h-4 w-1/4" />
      <Skeleton className="h-7 w-24" />
    </div>
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="flex gap-4 py-2 border-b border-[#A28089]/10">
          {Array.from({ length: columns }).map((_, cIdx) => (
            <Skeleton key={cIdx} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const ListSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="space-y-2.5">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="bg-[#131F33]/90 border border-[#A28089]/15 rounded-xl p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="w-8 h-8 rounded-full" />
          <div className="space-y-1">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        </div>
        <Skeleton className="h-6 w-16" />
      </div>
    ))}
  </div>
);

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner Skeleton */}
      <div className="h-28 bg-[#131F33]/90 border border-[#A28089]/20 rounded-2xl p-6 flex flex-col justify-between">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-4 w-2/3" />
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-[#131F33]/90 border border-[#A28089]/20 p-4 rounded-xl space-y-3">
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-2 w-3/4" />
          </div>
        ))}
      </div>

      {/* Table & List Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TableSkeleton rows={4} columns={4} />
        </div>
        <div>
          <CardSkeleton rows={3} />
        </div>
      </div>
    </div>
  );
};

