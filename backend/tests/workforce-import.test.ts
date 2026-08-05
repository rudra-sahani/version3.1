import { describe, it, before, beforeEach } from 'node:test';
import assert from 'node:assert';
import { v4 as uuidv4 } from 'uuid';
import { db, usersRepository, departmentsRepository, teamsRepository, designationsRepository } from '../repositories/db.js';
import { workforceImportValidator } from '../services/workforce-import-validator.js';
import { workforceImportProcessor } from '../services/workforce-import-processor.js';
import { workforceImportRepository } from '../repositories/workforce-import.repository.js';

describe('Enterprise Workforce Bulk Import Suite', () => {
  let testOrgId: string;
  let hrAdminUser: any;
  let managerUser: any;
  let employeeUser: any;

  before(async () => {
    testOrgId = uuidv4();

    // Setup base organization
    await db.organizationRepo.create({
      id: testOrgId,
      name: 'Acme Test Corp',
      org_code: 'ACME',
      industry: 'Technology',
      company_size: '500-1000'
    });

    // Create HR Admin
    hrAdminUser = await usersRepository.create({
      id: uuidv4(),
      employee_code: 'EMP-HR01',
      full_name: 'HR Admin User',
      email: 'hr.admin@acmetest.com',
      role: 'HR_ADMIN',
      organization_id: testOrgId,
      is_active: true,
      is_archived: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    // Create Manager
    managerUser = await usersRepository.create({
      id: uuidv4(),
      employee_code: 'EMP-MGR01',
      full_name: 'Manager User',
      email: 'manager@acmetest.com',
      role: 'MANAGER',
      organization_id: testOrgId,
      is_active: true,
      is_archived: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    // Create Employee
    employeeUser = await usersRepository.create({
      id: uuidv4(),
      employee_code: 'EMP-0001',
      full_name: 'Existing Employee',
      email: 'existing.employee@acmetest.com',
      role: 'EMPLOYEE',
      organization_id: testOrgId,
      is_active: true,
      is_archived: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
  });

  it('1. Should generate downloadable CSV template with standard columns and sample data', () => {
    const csvContent = workforceImportProcessor.getTemplateCsv();
    assert.ok(csvContent.includes('Employee ID,First Name,Last Name,Email,Phone,Department,Team,Designation,Manager Email,Employment Type,Joining Date,Location,Status,Organization'));
    assert.ok(csvContent.includes('sarah.jenkins@verireview.ai'));
    assert.ok(csvContent.includes('marcus.vance@verireview.ai'));
  });

  it('2. Should detect all validation defects in dataset (Duplicate IDs, Invalid Emails, Unknown Managers, Circular Reporting)', async () => {
    const dataset = [
      {
        row_number: 2,
        employee_id: 'EMP-101',
        first_name: 'Alice',
        last_name: 'Smith',
        email: 'invalid-email-format', // Invalid Email
        phone: '+1-555-1111',
        department: 'Engineering',
        team: 'Backend Core',
        designation: 'Staff Engineer',
        manager_email: 'unknown.manager@acmetest.com', // Unknown Manager
        employment_type: 'Full-time',
        joining_date: '2024-01-01',
        location: 'Remote',
        status: 'Active'
      },
      {
        row_number: 3,
        employee_id: 'EMP-102',
        first_name: 'Bob',
        last_name: 'Jones',
        email: 'bob.jones@acmetest.com',
        phone: '+1-555-2222',
        department: 'Engineering',
        team: 'Backend Core',
        designation: 'Senior Engineer',
        manager_email: 'charlie.brown@acmetest.com', // Circular reference target
        employment_type: 'Full-time',
        joining_date: '2024-02-01',
        location: 'Remote',
        status: 'Active'
      },
      {
        row_number: 4,
        employee_id: 'EMP-103',
        first_name: 'Charlie',
        last_name: 'Brown',
        email: 'charlie.brown@acmetest.com',
        phone: '+1-555-3333',
        department: 'Engineering',
        team: 'Backend Core',
        designation: 'Manager',
        manager_email: 'bob.jones@acmetest.com', // Circular reference loop
        employment_type: 'Full-time',
        joining_date: '2024-03-01',
        location: 'Remote',
        status: 'Active'
      },
      {
        row_number: 5,
        employee_id: 'EMP-101', // Duplicate Employee ID in file
        first_name: 'Duplicate',
        last_name: 'Code',
        email: 'duplicate.code@acmetest.com',
        phone: '+1-555-4444',
        department: 'Engineering',
        team: 'Backend Core',
        designation: 'Engineer',
        manager_email: '',
        employment_type: 'InvalidType', // Invalid employment type
        joining_date: 'invalid-date', // Invalid date
        location: 'Remote',
        status: 'InvalidStatus' // Invalid status
      }
    ];

    const result = await workforceImportValidator.validateDataset(dataset, testOrgId);

    assert.strictEqual(result.summary.can_import, false);
    assert.ok(result.summary.error_count > 0);

    // Verify individual detected errors
    const errorCodes = result.errors.map(e => e.code);
    assert.ok(errorCodes.includes('INVALID_EMAIL_FORMAT'), 'Should detect invalid email format');
    assert.ok(errorCodes.includes('UNKNOWN_MANAGER_EMAIL'), 'Should detect unknown manager email');
    assert.ok(errorCodes.includes('DUPLICATE_EMPLOYEE_ID_IN_FILE'), 'Should detect duplicate employee code in file');
    assert.ok(errorCodes.includes('INVALID_EMPLOYMENT_TYPE'), 'Should detect invalid employment type');
    assert.ok(errorCodes.includes('INVALID_DATE_FORMAT'), 'Should detect invalid joining date format');
    assert.ok(errorCodes.includes('INVALID_STATUS'), 'Should detect invalid status value');
    assert.ok(errorCodes.includes('CIRCULAR_REPORTING_DETECTED'), 'Should detect circular reporting relationship');
  });

  it('3. Should validate a clean dataset, detect new departments/teams/designations, and allow import', async () => {
    const cleanDataset = [
      {
        row_number: 2,
        employee_id: 'EMP-301',
        first_name: 'David',
        last_name: 'Miller',
        email: 'david.miller@acmetest.com',
        phone: '+1-555-5555',
        department: 'Cloud Infrastructure', // New Department
        team: 'DevOps & SRE',               // New Team
        designation: 'Principal Architect',  // New Designation
        manager_email: 'hr.admin@acmetest.com', // Existing manager
        employment_type: 'Full-time',
        joining_date: '2023-06-15',
        location: 'Seattle, WA',
        status: 'Active'
      },
      {
        row_number: 3,
        employee_id: 'EMP-302',
        first_name: 'Emma',
        last_name: 'Watson',
        email: 'emma.watson@acmetest.com',
        phone: '+1-555-6666',
        department: 'Cloud Infrastructure',
        team: 'DevOps & SRE',
        designation: 'Senior SRE Engineer',
        manager_email: 'david.miller@acmetest.com', // Reporting to David in same batch
        employment_type: 'Full-time',
        joining_date: '2024-01-10',
        location: 'Remote',
        status: 'Active'
      }
    ];

    const result = await workforceImportValidator.validateDataset(cleanDataset, testOrgId);

    assert.strictEqual(result.summary.can_import, true);
    assert.strictEqual(result.summary.invalid_records_count, 0);
    assert.strictEqual(result.summary.valid_records_count, 2);

    // Verify new entity detection
    assert.strictEqual(result.summary.new_departments.length, 1);
    assert.strictEqual(result.summary.new_departments[0].name, 'Cloud Infrastructure');

    assert.strictEqual(result.summary.new_teams.length, 1);
    assert.strictEqual(result.summary.new_teams[0].name, 'DevOps & SRE');

    assert.strictEqual(result.summary.new_designations.length, 2);
  });

  it('4. Should perform transaction-safe import, creating new entities and user records inside DB transaction', async () => {
    const fileBuffer = Buffer.from(workforceImportProcessor.getTemplateCsv(), 'utf-8');
    const { job, validation } = await workforceImportProcessor.createAndValidateJob(
      fileBuffer,
      'valid_test_template.csv',
      hrAdminUser.id,
      testOrgId
    );

    assert.ok(job.id);
    assert.strictEqual(validation.summary.can_import, true);

    // Execute Import Transaction
    const importResult = await workforceImportProcessor.executeImportTransaction(
      job.id,
      hrAdminUser.id,
      testOrgId,
      validation.parsed_records
    );

    assert.strictEqual(importResult.status, 'COMPLETED');
    assert.ok(importResult.imported_count > 0);

    // Verify imported users exist in DB with correct manager assignment
    const importedMarcus = await usersRepository.findByEmail('marcus.vance@verireview.ai');
    assert.ok(importedMarcus);
    assert.strictEqual(importedMarcus.full_name, 'Marcus Vance');

    const importedAlex = await usersRepository.findByEmail('alex.rivera@verireview.ai');
    assert.ok(importedAlex);
    assert.strictEqual(importedAlex.manager_id, importedMarcus.id);

    // Verify created department
    const createdDept = await departmentsRepository.findByName('Engineering', testOrgId);
    assert.ok(createdDept);
  });

  it('5. Should rollback transaction completely if error is encountered during execution', async () => {
    // Create an import job record
    const job = await workforceImportRepository.create({
      organization_id: testOrgId,
      imported_by: hrAdminUser.id,
      file_name: 'failing_test.csv',
      status: 'VALIDATED'
    });

    const invalidParsedRecords = [
      {
        row_number: 2,
        employee_code: 'EMP-999',
        first_name: 'Failing',
        last_name: 'Record',
        email: 'invalid-email-format-causes-failure', // Invalid email
        employment_type: 'Full-time',
        joining_date: '2024-01-01',
        location: 'Remote',
        status: 'Active'
      }
    ];

    try {
      await workforceImportProcessor.executeImportTransaction(
        job.id,
        hrAdminUser.id,
        testOrgId,
        invalidParsedRecords
      );
      assert.fail('Should have thrown validation failure and rolled back transaction');
    } catch (err: any) {
      assert.ok(err.message.includes('Transaction safety aborted'));
    }

    // Verify job status updated to FAILED
    const updatedJob = await workforceImportRepository.findById(job.id);
    assert.ok(updatedJob);
    assert.strictEqual(updatedJob.status, 'FAILED');
  });

  it('6. Should support large dataset imports efficiently (1,000 records)', async () => {
    const largeRows: any[] = [];
    for (let i = 1; i <= 1000; i++) {
      largeRows.push({
        row_number: i + 1,
        employee_id: `EMP-L${10000 + i}`,
        first_name: `BulkUser${i}`,
        last_name: 'PerformanceTest',
        email: `bulk.user.${i}@acmetest.com`,
        phone: `+1-555-${1000 + (i % 8000)}`,
        department: 'Performance Testing',
        team: 'Load Testing Team',
        designation: 'Benchmark Specialist',
        manager_email: 'hr.admin@acmetest.com',
        employment_type: 'Full-time',
        joining_date: '2024-01-01',
        location: 'Remote',
        status: 'Active'
      });
    }

    const startTime = Date.now();
    const result = await workforceImportValidator.validateDataset(largeRows, testOrgId);
    const durationMs = Date.now() - startTime;

    assert.strictEqual(result.summary.total_records, 1000);
    assert.strictEqual(result.summary.can_import, true);
    assert.ok(durationMs < 5000, `Large dataset validation completed in ${durationMs}ms (expected < 5000ms)`);
  });

  it('7. Should record historical import jobs and query import history', async () => {
    const history = await workforceImportRepository.findAll(testOrgId);
    assert.ok(history.length > 0);
    assert.ok(history.some(h => h.file_name === 'valid_test_template.csv'));
  });
});
