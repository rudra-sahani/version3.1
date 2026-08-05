import { Router, Response } from 'express';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.js';
import { rbacMiddleware } from '../middleware/rbac.js';
import { reviewCyclesRepository } from '../repositories/review-cycles.repository.js';
import { reviewCycleBuilderService } from '../services/review-cycle-builder.service.js';
import { reviewsRepository, usersRepository, feedbackRepository, departmentsRepository, teamsRepository } from '../repositories/db.js';

const router = Router();

// GET /api/v1/review-cycles - List all master review cycles with summary stats
router.get('/', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const definitions = await reviewCyclesRepository.findAll();
    const allReviews = await reviewsRepository.findAll();

    const enriched = definitions.map(def => {
      const linked = allReviews.filter((r: any) => r.cycle_definition_id === def.id);
      const totalEmployees = linked.length;
      const completedSelf = linked.filter((r: any) => r.self_review_status === 'SUBMITTED').length;
      const completedPeer = linked.filter((r: any) => r.peer_review_status === 'SUBMITTED').length;
      const completedManager = linked.filter((r: any) => r.manager_review_status === 'SUBMITTED').length;
      const completedFinalized = linked.filter((r: any) => r.status === 'FINALIZED').length;
      const awaitingHuman = linked.filter((r: any) => r.status === 'HUMAN_REVIEW').length;
      const inPipeline = linked.filter((r: any) => r.status === 'PIPELINE_RUNNING').length;

      return {
        ...def,
        stats: {
          totalEmployees,
          completedSelf,
          completedPeer,
          completedManager,
          completedFinalized,
          awaitingHuman,
          inPipeline
        }
      };
    });

    return res.json({
      success: true,
      data: enriched,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_FETCH_CYCLES', message: err.message || 'Failed to fetch review cycles' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/review-cycles - Create new Review Cycle definition via Wizard
router.post('/', authMiddleware, rbacMiddleware(['OWNER', 'HR_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      name,
      description,
      review_type,
      scope_type,
      target_department_ids,
      target_team_ids,
      target_user_ids,
      start_date,
      self_review_deadline,
      peer_review_deadline,
      manager_review_deadline,
      ai_processing_window,
      final_approval_deadline,
      feedback_sources,
      reviewer_assignments
    } = req.body;

    if (!name || !review_type || !scope_type || !start_date) {
      return res.status(400).json({
        success: false,
        error: { code: 'ERR_VALIDATION', message: 'Name, review_type, scope_type, and start_date are required' },
        timestamp: new Date().toISOString()
      });
    }

    const { cycleDefinition, assignedCount } = await reviewCycleBuilderService.createCycleDefinition({
      name,
      description,
      review_type,
      scope_type,
      target_department_ids: target_department_ids || [],
      target_team_ids: target_team_ids || [],
      target_user_ids: target_user_ids || [],
      start_date,
      self_review_deadline,
      peer_review_deadline,
      manager_review_deadline,
      ai_processing_window,
      final_approval_deadline,
      feedback_sources: feedback_sources || ["SELF_ASSESSMENT", "PEER_FEEDBACK", "MANAGER_FEEDBACK", "GOALS", "PROJECT_OUTCOMES", "MEETING_NOTES"],
      reviewer_assignments: reviewer_assignments || {}
    }, req.user!.id);

    return res.json({
      success: true,
      data: {
        cycle: cycleDefinition,
        assignedEmployeesCount: assignedCount
      },
      message: 'Review cycle created and target employees assigned successfully',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_CREATE_CYCLE', message: err.message || 'Failed to create review cycle' },
      timestamp: new Date().toISOString()
    });
  }
});

// GET /api/v1/review-cycles/dashboard/hr - HR Review Dashboard stats
router.get('/dashboard/hr', authMiddleware, rbacMiddleware(['OWNER', 'HR_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const definitions = await reviewCyclesRepository.findAll();
    const allReviews = await reviewsRepository.findAll();
    const allUsers = await usersRepository.findAll();
    const allDepts = await departmentsRepository.findAll();

    const activeCycles = definitions.filter(d => d.status === 'ACTIVE');
    const totalEmployees = allUsers.filter(u => !u.is_archived && u.is_active).length;

    const completedSelf = allReviews.filter((r: any) => r.self_review_status === 'SUBMITTED').length;
    const completedPeer = allReviews.filter((r: any) => r.peer_review_status === 'SUBMITTED').length;
    const completedManager = allReviews.filter((r: any) => r.manager_review_status === 'SUBMITTED').length;
    const humanReviewQueue = allReviews.filter((r: any) => r.status === 'HUMAN_REVIEW');
    const completedReports = allReviews.filter((r: any) => r.status === 'FINALIZED');
    const pendingReviews = allReviews.filter((r: any) => r.status !== 'FINALIZED');

    // Department completion progress
    const deptProgress = allDepts.map(d => {
      const deptUserIds = new Set(allUsers.filter(u => u.department_id === d.id).map(u => u.id));
      const deptReviews = allReviews.filter(r => deptUserIds.has(r.employee_id));
      const total = deptReviews.length;
      const completed = deptReviews.filter(r => r.status === 'FINALIZED').length;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 100;
      return {
        departmentId: d.id,
        departmentName: d.name,
        totalReviews: total,
        completedReviews: completed,
        completionPercentage: pct
      };
    });

    return res.json({
      success: true,
      data: {
        totalEmployees,
        activeCyclesCount: activeCycles.length,
        totalReviews: allReviews.length,
        completedSelf,
        completedPeer,
        completedManager,
        pendingReviewsCount: pendingReviews.length,
        humanReviewQueueCount: humanReviewQueue.length,
        completedReportsCount: completedReports.length,
        completionPercentage: allReviews.length > 0 ? Math.round((completedReports.length / allReviews.length) * 100) : 0,
        departmentProgress: deptProgress,
        activeCycles
      },
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_HR_DASHBOARD', message: err.message || 'Failed to load HR dashboard' },
      timestamp: new Date().toISOString()
    });
  }
});

// GET /api/v1/review-cycles/dashboard/manager - Manager Dashboard for direct reports
router.get('/dashboard/manager', authMiddleware, rbacMiddleware(['MANAGER', 'OWNER', 'HR_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const managerId = req.user!.id;
    const allUsers = await usersRepository.findAll();
    const directReports = allUsers.filter(u => u.manager_id === managerId && !u.is_archived);
    const directReportIds = new Set(directReports.map(u => u.id));

    const allReviews = await reviewsRepository.findAll();
    const managerReviews = allReviews.filter(r => directReportIds.has(r.employee_id) || r.manager_id === managerId);

    const pending = managerReviews.filter(r => r.status !== 'FINALIZED');
    const awaitingApproval = managerReviews.filter(r => r.status === 'HUMAN_REVIEW');
    const completed = managerReviews.filter(r => r.status === 'FINALIZED');

    const directReportsDetail = directReports.map(emp => {
      const userReview = managerReviews.find(r => r.employee_id === emp.id);
      return {
        employee: {
          id: emp.id,
          employeeCode: emp.employee_code,
          fullName: emp.full_name,
          email: emp.email,
          jobTitle: emp.job_title
        },
        review: userReview || null,
        status: userReview?.status || 'NOT_STARTED'
      };
    });

    return res.json({
      success: true,
      data: {
        totalDirectReports: directReports.length,
        pendingReviewsCount: pending.length,
        awaitingApprovalCount: awaitingApproval.length,
        completedReviewsCount: completed.length,
        directReports: directReportsDetail
      },
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_MANAGER_DASHBOARD', message: err.message || 'Failed to load Manager dashboard' },
      timestamp: new Date().toISOString()
    });
  }
});

// GET /api/v1/review-cycles/dashboard/employee - Employee Review Hub
router.get('/dashboard/employee', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const allReviews = await reviewsRepository.findAll();
    const userReviews = allReviews.filter(r => r.employee_id === userId);

    const activeCycleDefs = await reviewCyclesRepository.findAll();
    const activeCyclesMap = new Map(activeCycleDefs.map(d => [d.id, d]));

    const enriched = userReviews.map(r => {
      const def = (r as any).cycle_definition_id ? activeCyclesMap.get((r as any).cycle_definition_id) : null;
      return {
        ...r,
        cycleName: def?.name || r.review_period,
        deadlines: {
          selfReview: def?.self_review_deadline || null,
          peerReview: def?.peer_review_deadline || null,
          managerReview: def?.manager_review_deadline || null,
          finalApproval: def?.final_approval_deadline || null
        }
      };
    });

    return res.json({
      success: true,
      data: {
        currentReviews: enriched.filter(r => r.status !== 'FINALIZED'),
        completedReviews: enriched.filter(r => r.status === 'FINALIZED')
      },
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_EMPLOYEE_DASHBOARD', message: err.message || 'Failed to load Employee dashboard' },
      timestamp: new Date().toISOString()
    });
  }
});

// GET /api/v1/review-cycles/:id - Single master cycle definition details
router.get('/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const cycle = await reviewCyclesRepository.findById(req.params.id);
    if (!cycle) {
      return res.status(404).json({
        success: false,
        error: { code: 'ERR_NOT_FOUND', message: 'Review cycle definition not found' },
        timestamp: new Date().toISOString()
      });
    }

    const individualReviews = await reviewCyclesRepository.getIndividualReviewsForCycle(cycle.id);

    return res.json({
      success: true,
      data: {
        cycle,
        individualReviews
      },
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_FETCH_CYCLE', message: err.message || 'Failed to fetch review cycle' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/review-cycles/:id/launch
router.post('/:id/launch', authMiddleware, rbacMiddleware(['OWNER', 'HR_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await reviewCycleBuilderService.launchCycle(req.params.id, req.user!.id);
    return res.json({
      success: true,
      data: updated,
      message: 'Review cycle launched successfully',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_LAUNCH_CYCLE', message: err.message || 'Failed to launch review cycle' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/review-cycles/:id/pause
router.post('/:id/pause', authMiddleware, rbacMiddleware(['OWNER', 'HR_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await reviewCycleBuilderService.pauseCycle(req.params.id, req.user!.id);
    return res.json({
      success: true,
      data: updated,
      message: 'Review cycle paused',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_PAUSE_CYCLE', message: err.message || 'Failed to pause review cycle' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/review-cycles/:id/resume
router.post('/:id/resume', authMiddleware, rbacMiddleware(['OWNER', 'HR_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await reviewCycleBuilderService.resumeCycle(req.params.id, req.user!.id);
    return res.json({
      success: true,
      data: updated,
      message: 'Review cycle resumed',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_RESUME_CYCLE', message: err.message || 'Failed to resume review cycle' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/review-cycles/:id/close
router.post('/:id/close', authMiddleware, rbacMiddleware(['OWNER', 'HR_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await reviewCycleBuilderService.closeCycle(req.params.id, req.user!.id);
    return res.json({
      success: true,
      data: updated,
      message: 'Review cycle closed',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_CLOSE_CYCLE', message: err.message || 'Failed to close review cycle' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/review-cycles/:id/archive
router.post('/:id/archive', authMiddleware, rbacMiddleware(['OWNER', 'HR_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await reviewCycleBuilderService.archiveCycle(req.params.id, req.user!.id);
    return res.json({
      success: true,
      data: updated,
      message: 'Review cycle archived',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_ARCHIVE_CYCLE', message: err.message || 'Failed to archive review cycle' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/review-cycles/:id/clone
router.post('/:id/clone', authMiddleware, rbacMiddleware(['OWNER', 'HR_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const cloned = await reviewCycleBuilderService.cloneCycle(req.params.id, req.user!.id);
    return res.json({
      success: true,
      data: cloned,
      message: 'Review cycle cloned successfully',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_CLONE_CYCLE', message: err.message || 'Failed to clone review cycle' },
      timestamp: new Date().toISOString()
    });
  }
});

// POST /api/v1/review-cycles/:id/trigger-ai
router.post('/:id/trigger-ai', authMiddleware, rbacMiddleware(['OWNER', 'HR_ADMIN']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await reviewCycleBuilderService.triggerAIPipelineForCycle(req.params.id, req.user!.id);
    return res.json({
      success: true,
      data: result,
      message: `Triggered AI processing pipeline for ${result.triggeredCount} reviews`,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'ERR_TRIGGER_AI', message: err.message || 'Failed to trigger AI pipeline batch' },
      timestamp: new Date().toISOString()
    });
  }
});

export default router;
