export interface ExecutiveAnalyticsKpis {
  activeOrganizations: number;
  activeReviewCycles: number;
  totalReviewsCount: number;
  completedReviewsCount: number;
  reviewCompletionRate: number;
  employeeParticipationRate: number;
  aiProcessingSuccessRate: number;
  humanOverrideRate: number;
  biasDetectionRate: number;
  averageReviewDurationDays: number;
  totalAuditEvents: number;
  pendingHumanReviewsCount: number;
}

export interface TrendDataPoint {
  date: string;
  totalReviews: number;
  completedReviews: number;
  completionRate: number;
  biasFlagsCount: number;
  avgConfidence: number;
  humanOverrideRate: number;
}

export interface GroupPerformanceSummary {
  id: string;
  name: string;
  type: 'department' | 'team' | 'manager';
  totalReviews: number;
  completedReviews: number;
  completionRate: number;
  averageRating: number;
  biasFlagsCount: number;
  overrideRate: number;
}

export interface RatingBandCount {
  ratingBand: string;
  count: number;
  percentage: number;
}

export interface GroupRatingComparison {
  groupName: string;
  ratings: Record<string, number>;
  averageRating: number;
}

export interface RatingInflationAlert {
  groupId: string;
  groupName: string;
  groupType: 'department' | 'team' | 'manager';
  averageRating: number;
  highRatingPercentage: number;
  reason: string;
}

export interface RatingCompressionAlert {
  groupId: string;
  groupName: string;
  groupType: 'department' | 'team' | 'manager';
  dominantBand: string;
  bandPercentage: number;
  reason: string;
}

export interface OutlierItem {
  reviewId: string;
  employeeName: string;
  departmentName: string;
  reason: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  scoreDivergence?: number;
  biasFlagsCount?: number;
  aiConfidence?: number;
}

export interface CalibrationInsightsData {
  ratingDistributions: RatingBandCount[];
  departmentComparisons: GroupRatingComparison[];
  teamComparisons: GroupRatingComparison[];
  managerComparisons: GroupRatingComparison[];
  ratingInflationAlerts: RatingInflationAlert[];
  ratingCompressionAlerts: RatingCompressionAlert[];
  outliers: OutlierItem[];
}

export interface AiIntelligenceData {
  confidenceDistribution: {
    high: number;
    medium: number;
    low: number;
  };
  mostCommonBiasCategories: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  unsupportedClaimFrequency: {
    totalClaims: number;
    unsupportedClaimsCount: number;
    unsupportedRate: number;
  };
  evidenceCoverageScores: {
    level0_25: number;
    level26_50: number;
    level51_75: number;
    level76_100: number;
  };
  averageSynthesisConfidence: number;
  humanAcceptanceVsOverride: {
    acceptedUnchanged: number;
    editedOverridden: number;
    acceptanceRate: number;
    overrideRate: number;
  };
}

export interface ExecutiveAnalyticsData {
  kpis: ExecutiveAnalyticsKpis;
  trends: {
    timeline: TrendDataPoint[];
    departmentPerformance: GroupPerformanceSummary[];
    teamPerformance: GroupPerformanceSummary[];
    managerPerformance: GroupPerformanceSummary[];
  };
  calibration: CalibrationInsightsData;
  aiIntelligence: AiIntelligenceData;
  filtersApplied: {
    organizationId?: string;
    departmentId?: string;
    teamId?: string;
    reviewCycleId?: string;
    dateRange?: string;
  };
}
