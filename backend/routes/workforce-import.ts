import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { rbacMiddleware } from '../middleware/rbac.js';
import { workforceImportProcessor } from '../services/workforce-import-processor.js';
import { workforceImportRepository } from '../repositories/workforce-import.repository.js';
import { auditRepository } from '../repositories/audit.repository.js';

const router = Router();

// Middleware: Authenticate and restrict to OWNER or HR_ADMIN
router.use(authMiddleware);
router.use(rbacMiddleware(['OWNER', 'HR_ADMIN']));

/**
 * GET /api/v1/workforce-import/template
 * Download CSV Template with standard schema and sample rows.
 */
router.get('/template', (req: Request, res: Response) => {
  try {
    const csvContent = workforceImportProcessor.getTemplateCsv();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="VeriReview_Workforce_Import_Template.csv"');
    return res.status(200).send(csvContent);
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'TEMPLATE_GEN_ERROR', message: err.message || 'Failed to generate CSV template' },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * POST /api/v1/workforce-import/upload
 * Accepts CSV or Excel JSON payload / base64 or raw text, parses and creates a validated job preview.
 */
router.post('/upload', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const orgId = user?.organization_id || 'default-org';
    const { file_name, file_content, rows } = req.body;

    const fileName = file_name || 'workforce_import.csv';
    let fileBuffer: Buffer;

    if (Array.isArray(rows) && rows.length > 0) {
      // Re-convert rows array if passed directly
      const csvStr = [
        Object.keys(rows[0]).join(','),
        ...rows.map(r => Object.values(r).map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      ].join('\n');
      fileBuffer = Buffer.from(csvStr, 'utf-8');
    } else if (file_content) {
      if (file_content.startsWith('data:')) {
        const base64Data = file_content.split(',')[1];
        fileBuffer = Buffer.from(base64Data, 'base64');
      } else {
        fileBuffer = Buffer.from(file_content, 'utf-8');
      }
    } else {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_FILE', message: 'No file content or rows provided.' },
        timestamp: new Date().toISOString()
      });
    }

    const result = await workforceImportProcessor.createAndValidateJob(
      fileBuffer,
      fileName,
      user.id,
      orgId
    );

    return res.status(200).json({
      success: true,
      data: {
        job_id: result.job.id,
        file_name: result.job.file_name,
        status: result.job.status,
        summary: result.validation.summary,
        errors: result.validation.errors,
        warnings: result.validation.warnings,
        preview_rows: result.validation.rows.slice(0, 100), // Preview top 100 rows
        parsed_records: result.validation.parsed_records
      },
      message: 'File parsed and validated successfully.',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(400).json({
      success: false,
      error: { code: 'IMPORT_UPLOAD_ERROR', message: err.message || 'Failed to upload and parse workforce file.' },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * POST /api/v1/workforce-import/validate
 * Re-validates raw import dataset.
 */
router.post('/validate', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const orgId = user?.organization_id || 'default-org';
    const { rows } = req.body;

    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_ROWS', message: 'Rows array is required for revalidation.' },
        timestamp: new Date().toISOString()
      });
    }

    const validation = await workforceImportProcessor['workforceImportValidator'].validateDataset(rows, orgId);

    return res.status(200).json({
      success: true,
      data: {
        summary: validation.summary,
        errors: validation.errors,
        warnings: validation.warnings,
        preview_rows: validation.rows.slice(0, 100),
        parsed_records: validation.parsed_records
      },
      message: 'Dataset re-validated successfully.',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: err.message || 'Validation failed.' },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * POST /api/v1/workforce-import/confirm
 * Confirms and executes transaction-safe import.
 */
router.post('/confirm', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const orgId = user?.organization_id || 'default-org';
    const { job_id, parsed_records } = req.body;

    if (!job_id) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_JOB_ID', message: 'Job ID is required to execute import.' },
        timestamp: new Date().toISOString()
      });
    }

    if (!Array.isArray(parsed_records) || parsed_records.length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_PARSED_RECORDS', message: 'Parsed records are required to execute import.' },
        timestamp: new Date().toISOString()
      });
    }

    const result = await workforceImportProcessor.executeImportTransaction(
      job_id,
      user.id,
      orgId,
      parsed_records
    );

    return res.status(200).json({
      success: true,
      data: result,
      message: 'Enterprise workforce import completed successfully inside database transaction.',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(400).json({
      success: false,
      error: { code: 'IMPORT_EXECUTION_FAILED', message: err.message || 'Import execution failed and transaction was rolled back.' },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/v1/workforce-import/history
 * List historical workforce import jobs.
 */
router.get('/history', async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const orgId = user?.organization_id || 'default-org';

    const history = await workforceImportRepository.findAll(orgId);

    return res.status(200).json({
      success: true,
      data: history,
      message: 'Workforce import history retrieved successfully.',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'HISTORY_FETCH_ERROR', message: err.message || 'Failed to fetch import history.' },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/v1/workforce-import/history/:id
 * Retrieve details for a specific import job.
 */
router.get('/history/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const job = await workforceImportRepository.findById(id);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: { code: 'JOB_NOT_FOUND', message: `Import job '${id}' not found.` },
        timestamp: new Date().toISOString()
      });
    }

    return res.status(200).json({
      success: true,
      data: job,
      message: 'Import job details retrieved successfully.',
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'JOB_FETCH_ERROR', message: err.message || 'Failed to fetch job details.' },
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/v1/workforce-import/validation-report/:id
 * Download validation report as CSV or JSON.
 */
router.get('/validation-report/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const format = (req.query.format as string) || 'csv';
    const job = await workforceImportRepository.findById(id);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: { code: 'JOB_NOT_FOUND', message: `Import job '${id}' not found.` },
        timestamp: new Date().toISOString()
      });
    }

    const report = job.validation_report || {};
    const errors = report.errors || [];
    const warnings = report.warnings || [];

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="Validation_Report_${job.file_name}.json"`);
      return res.send(JSON.stringify(report, null, 2));
    }

    // CSV format
    const csvHeaders = ['Type', 'Row Number', 'Column', 'Field', 'Error Code', 'Message', 'Value'];
    const errorRows = errors.map((e: any) => [
      'ERROR',
      e.row_number,
      `"${String(e.column || '').replace(/"/g, '""')}"`,
      `"${String(e.field || '').replace(/"/g, '""')}"`,
      e.code,
      `"${String(e.message || '').replace(/"/g, '""')}"`,
      `"${String(e.value || '').replace(/"/g, '""')}"`
    ]);

    const warningRows = warnings.map((w: any) => [
      'WARNING',
      w.row_number,
      `"${String(w.column || '').replace(/"/g, '""')}"`,
      `"${String(w.field || '').replace(/"/g, '""')}"`,
      w.code,
      `"${String(w.message || '').replace(/"/g, '""')}"`,
      `"${String(w.value || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = [
      csvHeaders.join(','),
      ...errorRows.map((r: any[]) => r.join(',')),
      ...warningRows.map((r: any[]) => r.join(','))
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="Validation_Report_${job.file_name}.csv"`);
    return res.status(200).send(csvContent);
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: { code: 'REPORT_EXPORT_ERROR', message: err.message || 'Failed to generate validation report download.' },
      timestamp: new Date().toISOString()
    });
  }
});

export default router;
