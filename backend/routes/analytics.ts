import { Router, Response } from 'express';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { analyticsService } from '../services/analytics.service.ts';

const router = Router();

/**
 * GET /api/v1/analytics/dashboard
 * Retrieves comprehensive Executive Analytics & Intelligence Platform data.
 * Query Params:
 *  - organizationId
 *  - departmentId
 *  - teamId
 *  - reviewCycleId
 *  - dateRange ('30d' | '90d' | '1y' | 'all')
 */
router.get('/dashboard', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'ERR_UNAUTHORIZED', message: 'User authentication required' },
        timestamp: new Date().toISOString()
      });
    }

    const { organizationId, departmentId, teamId, reviewCycleId, dateRange } = req.query;

    const analyticsData = await analyticsService.getExecutiveAnalytics(user, {
      organizationId: typeof organizationId === 'string' ? organizationId : undefined,
      departmentId: typeof departmentId === 'string' ? departmentId : undefined,
      teamId: typeof teamId === 'string' ? teamId : undefined,
      reviewCycleId: typeof reviewCycleId === 'string' ? reviewCycleId : undefined,
      dateRange: typeof dateRange === 'string' ? dateRange : undefined
    });

    return res.json({
      success: true,
      data: analyticsData,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error('Error fetching executive analytics:', error);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_ANALYTICS_FAILED', message: error.message || 'Failed to generate executive analytics' },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/v1/analytics/export
 * Exports executive report in CSV, PDF (HTML), or JSON format.
 * Query Params:
 *  - format: 'csv' | 'pdf' | 'json'
 *  - organizationId, departmentId, teamId, reviewCycleId, dateRange
 */
router.get('/export', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'ERR_UNAUTHORIZED', message: 'User authentication required' },
        timestamp: new Date().toISOString()
      });
    }

    const format = (req.query.format as string)?.toLowerCase() || 'csv';
    if (!['csv', 'pdf', 'json'].includes(format)) {
      return res.status(400).json({
        success: false,
        error: { code: 'ERR_INVALID_FORMAT', message: 'Export format must be csv, pdf, or json' },
        timestamp: new Date().toISOString()
      });
    }

    const analyticsData = await analyticsService.getExecutiveAnalytics(user, {
      organizationId: typeof req.query.organizationId === 'string' ? req.query.organizationId : undefined,
      departmentId: typeof req.query.departmentId === 'string' ? req.query.departmentId : undefined,
      teamId: typeof req.query.teamId === 'string' ? req.query.teamId : undefined,
      reviewCycleId: typeof req.query.reviewCycleId === 'string' ? req.query.reviewCycleId : undefined,
      dateRange: typeof req.query.dateRange === 'string' ? req.query.dateRange : undefined
    });

    const exportResult = await analyticsService.generateExport(
      analyticsData,
      format as 'csv' | 'pdf' | 'json',
      user.id
    );

    res.setHeader('Content-Type', exportResult.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${exportResult.filename}"`);
    return res.send(exportResult.content);
  } catch (error: any) {
    console.error('Error exporting executive report:', error);
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_EXPORT_FAILED', message: error.message || 'Failed to export executive analytics report' },
      timestamp: new Date().toISOString()
    });
  }
});

export default router;
