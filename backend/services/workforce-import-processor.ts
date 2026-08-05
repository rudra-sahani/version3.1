import * as XLSX from 'xlsx';
import { v4 as uuidv4 } from 'uuid';
import { withTransaction } from '../repositories/pg-client.js';
import { usersRepository } from '../repositories/users.repository.js';
import { departmentsRepository } from '../repositories/departments.repository.js';
import { teamsRepository } from '../repositories/teams.repository.js';
import { designationsRepository } from '../repositories/designations.repository.js';
import { auditRepository } from '../repositories/audit.repository.js';
import { workforceImportRepository, WorkforceImportJobRecord } from '../repositories/workforce-import.repository.ts';
import { workforceImportValidator, RawImportRow, ValidationResult } from './workforce-import-validator.ts';
import { DbUser } from '../repositories/db.js';

export interface ImportExecutionResult {
  job_id: string;
  audit_id: string;
  status: 'COMPLETED' | 'FAILED' | 'ROLLBACK';
  imported_count: number;
  updated_count: number;
  skipped_count: number;
  created_departments_count: number;
  created_teams_count: number;
  created_designations_count: number;
  duration_ms: number;
  summary: any;
}

export class WorkforceImportProcessor {
  /**
   * Generates downloadable CSV template with standard header and realistic sample data.
   */
  getTemplateCsv(): string {
    const headers = [
      'Employee ID',
      'First Name',
      'Last Name',
      'Email',
      'Phone',
      'Department',
      'Team',
      'Designation',
      'Manager Email',
      'Employment Type',
      'Joining Date',
      'Location',
      'Status',
      'Organization'
    ];

    const sampleRows = [
      [
        'EMP-2001',
        'Sarah',
        'Jenkins',
        'sarah.jenkins@verireview.ai',
        '+1-555-0101',
        'Engineering',
        'Backend Core',
        'Principal Engineer',
        '', // Top level owner/vp
        'Full-time',
        '2022-03-15',
        'San Francisco, CA',
        'Active',
        'Acme Global'
      ],
      [
        'EMP-2002',
        'Marcus',
        'Vance',
        'marcus.vance@verireview.ai',
        '+1-555-0102',
        'Engineering',
        'Backend Core',
        'Engineering Manager',
        'sarah.jenkins@verireview.ai',
        'Full-time',
        '2023-01-10',
        'New York, NY',
        'Active',
        'Acme Global'
      ],
      [
        'EMP-2003',
        'Alex',
        'Rivera',
        'alex.rivera@verireview.ai',
        '+1-555-0103',
        'Engineering',
        'Backend Core',
        'Senior Software Engineer',
        'marcus.vance@verireview.ai',
        'Full-time',
        '2024-05-01',
        'Remote',
        'Active',
        'Acme Global'
      ],
      [
        'EMP-2004',
        'Elena',
        'Rostova',
        'elena.rostova@verireview.ai',
        '+1-555-0104',
        'Product & Design',
        'UX Research',
        'Product Design Director',
        'sarah.jenkins@verireview.ai',
        'Full-time',
        '2023-08-20',
        'London, UK',
        'Active',
        'Acme Global'
      ],
      [
        'EMP-2005',
        'David',
        'Chen',
        'david.chen@verireview.ai',
        '+1-555-0105',
        'Sales & Marketing',
        'Enterprise Sales',
        'Account Executive',
        'elena.rostova@verireview.ai',
        'Contractor',
        '2025-02-01',
        'Austin, TX',
        'Active',
        'Acme Global'
      ]
    ];

    const csvLines = [
      headers.join(','),
      ...sampleRows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ];

    return csvLines.join('\n');
  }

  /**
   * Parses buffer (CSV or Excel .xlsx) into RawImportRow[]
   */
  parseFileBuffer(buffer: Buffer, fileName: string): RawImportRow[] {
    const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true, cellNF: false, cellText: false });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error('Uploaded spreadsheet file contains no valid worksheets.');
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });

    if (!rawData || rawData.length === 0) {
      throw new Error('Uploaded spreadsheet file is empty.');
    }

    return rawData.map((row, index) => {
      const formatted: RawImportRow = {
        row_number: index + 2, // Row 1 is header
        ...row
      };
      return formatted;
    });
  }

  /**
   * Validates and returns preview without applying mutations. Creates job record.
   */
  async createAndValidateJob(
    fileBuffer: Buffer,
    fileName: string,
    importedByUserId: string,
    organizationId: string
  ): Promise<{ job: WorkforceImportJobRecord; validation: ValidationResult }> {
    const startTime = Date.now();
    const rows = this.parseFileBuffer(fileBuffer, fileName);

    const validation = await workforceImportValidator.validateDataset(rows, organizationId);
    const durationMs = Date.now() - startTime;

    const job = await workforceImportRepository.create({
      organization_id: organizationId,
      imported_by: importedByUserId,
      file_name: fileName,
      status: validation.summary.can_import ? 'VALIDATED' : 'FAILED',
      record_count: validation.summary.total_records,
      success_count: validation.summary.valid_records_count,
      failure_count: validation.summary.invalid_records_count,
      duration_ms: durationMs,
      created_departments_count: validation.summary.new_departments.length,
      created_teams_count: validation.summary.new_teams.length,
      created_designations_count: validation.summary.new_designations.length,
      validation_report: {
        summary: validation.summary,
        errors: validation.errors,
        warnings: validation.warnings
      },
      summary: validation.summary
    });

    return { job, validation };
  }

  /**
   * Performs transaction-safe import of validated records.
   */
  async executeImportTransaction(
    jobId: string,
    importedByUserId: string,
    organizationId: string,
    parsedRecords: any[]
  ): Promise<ImportExecutionResult> {
    const startTime = Date.now();
    const job = await workforceImportRepository.findById(jobId);
    if (!job) {
      throw new Error(`Import Job ID '${jobId}' not found.`);
    }

    const auditId = uuidv4();

    try {
      const result = await withTransaction(async (client) => {
        // 1. Audit Log: Import Started
        await auditRepository.log({
          log_id: auditId,
          event_type: 'WORKFORCE_IMPORT_STARTED',
          actor_type: 'human',
          actor_id: importedByUserId,
          details: {
            job_id: jobId,
            file_name: job.file_name,
            total_records: parsedRecords.length,
            organization_id: organizationId
          }
        }, client);

        // 2. Perform fresh validation inside transaction
        const validation = await workforceImportValidator.validateDataset(parsedRecords, organizationId);

        if (!validation.summary.can_import) {
          // Log Rollback & throw error
          await auditRepository.log({
            log_id: uuidv4(),
            event_type: 'WORKFORCE_IMPORT_ROLLBACK_TRIGGERED',
            actor_type: 'human',
            actor_id: importedByUserId,
            details: {
              job_id: jobId,
              reason: 'Validation failed during execution transaction',
              errors_count: validation.errors.length
            }
          }, client);

          throw new Error(`Transaction safety aborted: dataset contains ${validation.errors.length} critical validation error(s).`);
        }

        // 3. Auto-create new Departments inside transaction
        const createdDeptsMap = new Map<string, string>(); // lower_name -> dept_id
        for (const deptItem of validation.summary.new_departments) {
          const newDeptId = uuidv4();
          const dept = await departmentsRepository.create({
            id: newDeptId,
            name: deptItem.name,
            description: `Auto-created during bulk import '${job.file_name}'`,
            organization_id: organizationId,
            is_archived: false,
            created_at: new Date().toISOString()
          }, client);
          createdDeptsMap.set(deptItem.name.toLowerCase().trim(), dept.id);
        }

        // Fetch all current depts to ensure comprehensive ID lookup
        const allDepts = await departmentsRepository.findAll({ organizationId, includeArchived: true });
        allDepts.forEach(d => createdDeptsMap.set(d.name.toLowerCase().trim(), d.id));

        // 4. Auto-create new Designations inside transaction
        const createdDesignationsMap = new Map<string, string>(); // lower_title -> desig_id
        for (const desigItem of validation.summary.new_designations) {
          const newDesigId = uuidv4();
          const deptId = desigItem.department ? createdDeptsMap.get(desigItem.department.toLowerCase().trim()) : null;
          const desig = await designationsRepository.create({
            id: newDesigId,
            organization_id: organizationId,
            title: desigItem.name,
            description: `Auto-created during bulk import '${job.file_name}'`,
            department_id: deptId || null,
            seniority_level: 3,
            job_family: 'Operations'
          });
          createdDesignationsMap.set(desigItem.name.toLowerCase().trim(), desig.id);
        }

        const allDesignations = await designationsRepository.findAll({ organizationId, includeArchived: true });
        allDesignations.forEach(des => createdDesignationsMap.set(des.title.toLowerCase().trim(), des.id));

        // 5. Auto-create new Teams inside transaction
        const createdTeamsMap = new Map<string, string>(); // lower_name -> team_id
        for (const teamItem of validation.summary.new_teams) {
          const newTeamId = uuidv4();
          const deptId = teamItem.department ? createdDeptsMap.get(teamItem.department.toLowerCase().trim()) : null;
          const team = await teamsRepository.create({
            id: newTeamId,
            name: teamItem.name,
            description: `Auto-created during bulk import '${job.file_name}'`,
            department_id: deptId || null,
            organization_id: organizationId,
            is_archived: false,
            created_at: new Date().toISOString()
          }, client);
          createdTeamsMap.set(teamItem.name.toLowerCase().trim(), team.id);
        }

        const allTeams = await teamsRepository.findAll({ organizationId, includeArchived: true });
        allTeams.forEach(t => createdTeamsMap.set(t.name.toLowerCase().trim(), t.id));

        // 6. User Processing Pass 1: Upsert Users
        let importedCount = 0;
        let updatedCount = 0;
        const userEmailToIdMap = new Map<string, string>();

        for (const rec of validation.parsed_records) {
          const existingUser = await usersRepository.findByEmail(rec.email);

          const deptId = rec.department_name ? createdDeptsMap.get(rec.department_name.toLowerCase().trim()) || null : null;
          const teamId = rec.team_name ? createdTeamsMap.get(rec.team_name.toLowerCase().trim()) || null : null;
          const desigId = rec.designation_title ? createdDesignationsMap.get(rec.designation_title.toLowerCase().trim()) || null : null;

          if (existingUser) {
            // Update existing employee
            const updated = await usersRepository.update(existingUser.id, {
              employee_code: rec.employee_code || existingUser.employee_code,
              full_name: rec.full_name,
              phone: rec.phone || existingUser.phone,
              department_id: deptId || existingUser.department_id,
              team_id: teamId || existingUser.team_id,
              designation_id: desigId || existingUser.designation_id,
              job_title: rec.designation_title || existingUser.job_title,
              employment_type: rec.employment_type || existingUser.employment_type,
              joining_date: rec.joining_date || existingUser.joining_date,
              location: rec.location || existingUser.location,
              organization_id: organizationId,
              is_active: rec.is_active
            }, client);

            if (updated) {
              userEmailToIdMap.set(rec.email.toLowerCase(), updated.id);
              updatedCount++;
            }
          } else {
            // Create new employee
            const newUserId = uuidv4();
            const newUser: DbUser = {
              id: newUserId,
              employee_code: rec.employee_code,
              full_name: rec.full_name,
              email: rec.email,
              role: 'EMPLOYEE',
              phone: rec.phone || null,
              department_id: deptId,
              team_id: teamId,
              designation_id: desigId,
              job_title: rec.designation_title || 'Software Engineer',
              employment_type: rec.employment_type || 'Full-time',
              joining_date: rec.joining_date || new Date().toISOString().split('T')[0],
              location: rec.location || 'Remote',
              organization_id: organizationId,
              is_active: rec.is_active,
              is_archived: false,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            };

            const created = await usersRepository.create(newUser, client);
            userEmailToIdMap.set(rec.email.toLowerCase(), created.id);
            importedCount++;
          }
        }

        // 7. User Processing Pass 2: Establish Manager Hierarchy
        for (const rec of validation.parsed_records) {
          if (rec.manager_email) {
            const empUserId = userEmailToIdMap.get(rec.email.toLowerCase());
            if (!empUserId) continue;

            const lowerMgrEmail = rec.manager_email.toLowerCase();
            let mgrUserId = userEmailToIdMap.get(lowerMgrEmail);

            if (!mgrUserId) {
              const mgrUser = await usersRepository.findByEmail(lowerMgrEmail);
              if (mgrUser) mgrUserId = mgrUser.id;
            }

            if (mgrUserId && empUserId !== mgrUserId) {
              await usersRepository.assignManager(empUserId, mgrUserId, client);
            }
          }
        }

        const durationMs = Date.now() - startTime;

        // 8. Audit Log: Import Completed
        await auditRepository.log({
          log_id: uuidv4(),
          event_type: 'WORKFORCE_IMPORT_COMPLETED',
          actor_type: 'human',
          actor_id: importedByUserId,
          details: {
            job_id: jobId,
            file_name: job.file_name,
            imported_count: importedCount,
            updated_count: updatedCount,
            duration_ms: durationMs,
            created_departments: validation.summary.new_departments.length,
            created_teams: validation.summary.new_teams.length,
            created_designations: validation.summary.new_designations.length
          }
        }, client);

        const executionSummary = {
          imported_count: importedCount,
          updated_count: updatedCount,
          total_processed: importedCount + updatedCount,
          duration_ms: durationMs,
          created_departments: validation.summary.new_departments,
          created_teams: validation.summary.new_teams,
          created_designations: validation.summary.new_designations,
          completed_at: new Date().toISOString()
        };

        // Update Job Record
        await workforceImportRepository.update(jobId, {
          status: 'COMPLETED',
          success_count: importedCount + updatedCount,
          failure_count: 0,
          duration_ms: durationMs,
          created_departments_count: validation.summary.new_departments.length,
          created_teams_count: validation.summary.new_teams.length,
          created_designations_count: validation.summary.new_designations.length,
          summary: executionSummary,
          audit_id: auditId
        });

        return {
          job_id: jobId,
          audit_id: auditId,
          status: 'COMPLETED' as const,
          imported_count: importedCount,
          updated_count: updatedCount,
          skipped_count: 0,
          created_departments_count: validation.summary.new_departments.length,
          created_teams_count: validation.summary.new_teams.length,
          created_designations_count: validation.summary.new_designations.length,
          duration_ms: durationMs,
          summary: executionSummary
        };
      });

      return result;
    } catch (err: any) {
      const durationMs = Date.now() - startTime;

      // Log Failure in DB outside transaction
      await workforceImportRepository.update(jobId, {
        status: 'FAILED',
        duration_ms: durationMs,
        summary: {
          error: err.message || 'Import transaction aborted',
          failed_at: new Date().toISOString()
        }
      });

      await auditRepository.log({
        log_id: uuidv4(),
        event_type: 'WORKFORCE_IMPORT_FAILED',
        actor_type: 'human',
        actor_id: importedByUserId,
        details: {
          job_id: jobId,
          error: err.message
        }
      });

      throw err;
    }
  }
}

export const workforceImportProcessor = new WorkforceImportProcessor();
