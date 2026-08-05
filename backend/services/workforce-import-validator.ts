import { usersRepository } from '../repositories/users.repository.js';
import { departmentsRepository } from '../repositories/departments.repository.js';
import { teamsRepository } from '../repositories/teams.repository.js';
import { designationsRepository } from '../repositories/designations.repository.js';

export interface RawImportRow {
  row_number: number;
  employee_id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  department?: string;
  team?: string;
  designation?: string;
  manager_email?: string;
  employment_type?: string;
  joining_date?: string;
  location?: string;
  status?: string;
  organization?: string;
  [key: string]: any;
}

export interface ValidationErrorItem {
  row_number: number;
  column?: string;
  field?: string;
  code: string;
  message: string;
  severity: 'ERROR' | 'WARNING';
  value?: string;
}

export interface ParsedEmployeeRecord {
  row_number: number;
  employee_code: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string | null;
  department_name: string | null;
  team_name: string | null;
  designation_title: string | null;
  manager_email: string | null;
  employment_type: string;
  joining_date: string;
  location: string;
  status: string;
  is_active: boolean;
  organization_name?: string | null;
}

export interface ValidationSummary {
  total_records: number;
  valid_records_count: number;
  invalid_records_count: number;
  warning_records_count: number;
  error_count: number;
  warning_count: number;
  new_departments: Array<{ name: string; count: number }>;
  new_teams: Array<{ name: string; department?: string; count: number }>;
  new_designations: Array<{ name: string; department?: string; count: number }>;
  manager_relationships_count: number;
  can_import: boolean;
}

export interface ValidationResult {
  summary: ValidationSummary;
  errors: ValidationErrorItem[];
  warnings: ValidationErrorItem[];
  rows: Array<RawImportRow & { _isValid: boolean; _errors: string[]; _warnings: string[] }>;
  parsed_records: ParsedEmployeeRecord[];
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const VALID_EMPLOYMENT_TYPES = ['full-time', 'part-time', 'contractor', 'intern', 'consultant', 'temporary'];
const VALID_STATUS_VALUES = ['active', 'inactive', 'on leave', 'suspended', 'terminated'];

export class WorkforceImportValidator {
  async validateDataset(
    rows: RawImportRow[],
    organizationId: string
  ): Promise<ValidationResult> {
    const errors: ValidationErrorItem[] = [];
    const warnings: ValidationErrorItem[] = [];
    const parsedRecords: ParsedEmployeeRecord[] = [];

    // 1. Pre-fetch existing database state for quick lookup
    const existingUsers = await usersRepository.findByOrgId(organizationId, true);
    const existingDepts = await departmentsRepository.findAll({ organizationId, includeArchived: true });
    const existingTeams = await teamsRepository.findAll({ organizationId, includeArchived: true });
    const existingDesignations = await designationsRepository.findAll({ organizationId, includeArchived: true });

    // Lookup sets/maps
    const dbEmailMap = new Map<string, string>(); // lower_email -> user_id
    const dbCodeMap = new Map<string, string>();  // lower_code -> user_id
    existingUsers.forEach(u => {
      if (u.email) dbEmailMap.set(u.email.toLowerCase().trim(), u.id);
      if (u.employee_code) dbCodeMap.set(u.employee_code.toLowerCase().trim(), u.id);
    });

    const deptMap = new Map<string, string>(); // lower_name -> dept_id
    existingDepts.forEach(d => deptMap.set(d.name.toLowerCase().trim(), d.id));

    const teamMap = new Map<string, string>(); // lower_name -> team_id
    existingTeams.forEach(t => teamMap.set(t.name.toLowerCase().trim(), t.id));

    const designationMap = new Map<string, string>(); // lower_title -> des_id
    existingDesignations.forEach(des => designationMap.set(des.title.toLowerCase().trim(), des.id));

    // Maps to track in-file duplicates and relationships
    const fileEmailRows = new Map<string, number[]>(); // lower_email -> row_numbers[]
    const fileCodeRows = new Map<string, number[]>();  // lower_code -> row_numbers[]
    const fileRowSignatures = new Map<string, number[]>(); // row_signature -> row_numbers[]
    const fileEmailsSet = new Set<string>();           // lower_email

    const newDeptCounts = new Map<string, number>();
    const newTeamCounts = new Map<string, { department?: string; count: number }>();
    const newDesignationCounts = new Map<string, { department?: string; count: number }>();

    let managerRelationshipsCount = 0;

    // First Pass: Collect in-file identifiers and detect file-level duplicates
    rows.forEach((row, idx) => {
      const rowNum = row.row_number || idx + 1;
      const empCode = String(row.employee_id || row['Employee ID'] || '').trim();
      const email = String(row.email || row['Email'] || '').trim().toLowerCase();

      if (email) {
        fileEmailsSet.add(email);
        const list = fileEmailRows.get(email) || [];
        list.push(rowNum);
        fileEmailRows.set(email, list);
      }

      if (empCode) {
        const codeKey = empCode.toLowerCase();
        const list = fileCodeRows.get(codeKey) || [];
        list.push(rowNum);
        fileCodeRows.set(codeKey, list);
      }

      // Check row duplicate signature
      const rowSig = `${empCode}|${email}|${String(row.first_name || row['First Name'] || '').trim().toLowerCase()}|${String(row.last_name || row['Last Name'] || '').trim().toLowerCase()}`;
      if (rowSig.length > 5) {
        const sigList = fileRowSignatures.get(rowSig) || [];
        sigList.push(rowNum);
        fileRowSignatures.set(rowSig, sigList);
      }
    });

    // Check File-level Duplicate Emails
    fileEmailRows.forEach((rowNums, email) => {
      if (rowNums.length > 1) {
        rowNums.forEach(rowNum => {
          errors.push({
            row_number: rowNum,
            column: 'Email',
            field: 'email',
            code: 'DUPLICATE_EMAIL_IN_FILE',
            message: `Duplicate Email address '${email}' found in file (rows: ${rowNums.join(', ')})`,
            severity: 'ERROR',
            value: email
          });
        });
      }
    });

    // Check File-level Duplicate Employee IDs
    fileCodeRows.forEach((rowNums, code) => {
      if (rowNums.length > 1) {
        rowNums.forEach(rowNum => {
          errors.push({
            row_number: rowNum,
            column: 'Employee ID',
            field: 'employee_id',
            code: 'DUPLICATE_EMPLOYEE_ID_IN_FILE',
            message: `Duplicate Employee ID '${code.toUpperCase()}' found in file (rows: ${rowNums.join(', ')})`,
            severity: 'ERROR',
            value: code.toUpperCase()
          });
        });
      }
    });

    // Check Exact Row Duplicates
    fileRowSignatures.forEach((rowNums, sig) => {
      if (rowNums.length > 1) {
        rowNums.slice(1).forEach(rowNum => {
          warnings.push({
            row_number: rowNum,
            column: 'General',
            code: 'DUPLICATE_ROW_IN_FILE',
            message: `Row ${rowNum} appears to be an exact duplicate of row ${rowNums[0]}`,
            severity: 'WARNING'
          });
        });
      }
    });

    // Second Pass: Row-by-Row Deep Validation
    const processedRows: Array<RawImportRow & { _isValid: boolean; _errors: string[]; _warnings: string[] }> = [];

    // Map for reporting hierarchy verification: emp_email -> manager_email
    const fileReportingMap = new Map<string, string>();

    for (let i = 0; i < rows.length; i++) {
      const raw = rows[i];
      const rowNum = raw.row_number || i + 1;

      const empCode = String(raw.employee_id || raw['Employee ID'] || raw['EmployeeId'] || raw['employee_code'] || '').trim();
      const firstName = String(raw.first_name || raw['First Name'] || raw['FirstName'] || '').trim();
      const lastName = String(raw.last_name || raw['Last Name'] || raw['LastName'] || '').trim();
      const email = String(raw.email || raw['Email'] || raw['email_address'] || '').trim();
      const phone = String(raw.phone || raw['Phone'] || raw['PhoneNumber'] || '').trim();
      const deptName = String(raw.department || raw['Department'] || raw['department_name'] || '').trim();
      const teamName = String(raw.team || raw['Team'] || raw['team_name'] || '').trim();
      const designationTitle = String(raw.designation || raw['Designation'] || raw['Job Title'] || raw['title'] || '').trim();
      const managerEmail = String(raw.manager_email || raw['Manager Email'] || raw['ManagerEmail'] || raw['manager'] || '').trim();
      const employmentTypeRaw = String(raw.employment_type || raw['Employment Type'] || raw['EmploymentType'] || 'Full-time').trim();
      const joiningDateRaw = String(raw.joining_date || raw['Joining Date'] || raw['JoiningDate'] || raw['Start Date'] || '').trim();
      const location = String(raw.location || raw['Location'] || raw['Office Location'] || 'Remote').trim();
      const statusRaw = String(raw.status || raw['Status'] || raw['Employment Status'] || 'Active').trim();
      const orgName = String(raw.organization || raw['Organization'] || raw['Organization Name'] || '').trim();

      const rowErrors: string[] = [];
      const rowWarnings: string[] = [];

      // 1. Required Fields Check
      if (!empCode) {
        const msg = 'Missing required field: Employee ID';
        errors.push({ row_number: rowNum, column: 'Employee ID', field: 'employee_id', code: 'MISSING_EMPLOYEE_ID', message: msg, severity: 'ERROR' });
        rowErrors.push(msg);
      }

      if (!firstName) {
        const msg = 'Missing required field: First Name';
        errors.push({ row_number: rowNum, column: 'First Name', field: 'first_name', code: 'MISSING_FIRST_NAME', message: msg, severity: 'ERROR' });
        rowErrors.push(msg);
      }

      if (!lastName) {
        const msg = 'Missing required field: Last Name';
        errors.push({ row_number: rowNum, column: 'Last Name', field: 'last_name', code: 'MISSING_LAST_NAME', message: msg, severity: 'ERROR' });
        rowErrors.push(msg);
      }

      if (!email) {
        const msg = 'Missing required field: Email';
        errors.push({ row_number: rowNum, column: 'Email', field: 'email', code: 'MISSING_EMAIL', message: msg, severity: 'ERROR' });
        rowErrors.push(msg);
      } else {
        // 2. Email Format Check
        if (!EMAIL_REGEX.test(email)) {
          const msg = `Invalid Email format '${email}'`;
          errors.push({ row_number: rowNum, column: 'Email', field: 'email', code: 'INVALID_EMAIL_FORMAT', message: msg, severity: 'ERROR', value: email });
          rowErrors.push(msg);
        } else {
          // 3. Database Duplicate Email Check
          const lowerEmail = email.toLowerCase();
          if (dbEmailMap.has(lowerEmail)) {
            // Note: If user exists in DB, check if this is an update or conflict
            const existingId = dbEmailMap.get(lowerEmail);
            rowWarnings.push(`Email '${email}' already exists in database (User ID: ${existingId}). Existing record will be updated.`);
            warnings.push({
              row_number: rowNum,
              column: 'Email',
              field: 'email',
              code: 'EXISTING_EMAIL_IN_DB',
              message: `Email '${email}' exists in database and will be updated.`,
              severity: 'WARNING',
              value: email
            });
          }
        }
      }

      // 4. Database Duplicate Employee Code Check
      if (empCode) {
        const lowerCode = empCode.toLowerCase();
        if (dbCodeMap.has(lowerCode)) {
          const existingId = dbCodeMap.get(lowerCode);
          rowWarnings.push(`Employee ID '${empCode}' exists in database (User ID: ${existingId}). Existing record will be updated.`);
          warnings.push({
            row_number: rowNum,
            column: 'Employee ID',
            field: 'employee_id',
            code: 'EXISTING_EMPLOYEE_ID_IN_DB',
            message: `Employee ID '${empCode}' exists in database and will be updated.`,
            severity: 'WARNING',
            value: empCode
          });
        }
      }

      // 5. Department Check
      if (deptName) {
        const deptKey = deptName.toLowerCase();
        if (!deptMap.has(deptKey)) {
          newDeptCounts.set(deptName, (newDeptCounts.get(deptName) || 0) + 1);
          const msg = `Department '${deptName}' does not exist and will be automatically created upon import.`;
          warnings.push({ row_number: rowNum, column: 'Department', field: 'department', code: 'NEW_DEPARTMENT_DETECTED', message: msg, severity: 'WARNING', value: deptName });
          rowWarnings.push(msg);
        }
      }

      // 6. Team Check
      if (teamName) {
        const teamKey = teamName.toLowerCase();
        if (!teamMap.has(teamKey)) {
          const existing = newTeamCounts.get(teamName) || { department: deptName, count: 0 };
          newTeamCounts.set(teamName, { department: deptName, count: existing.count + 1 });
          const msg = `Team '${teamName}' does not exist and will be automatically created upon import.`;
          warnings.push({ row_number: rowNum, column: 'Team', field: 'team', code: 'NEW_TEAM_DETECTED', message: msg, severity: 'WARNING', value: teamName });
          rowWarnings.push(msg);
        }
      }

      // 7. Designation Check
      if (designationTitle) {
        const desKey = designationTitle.toLowerCase();
        if (!designationMap.has(desKey)) {
          const existing = newDesignationCounts.get(designationTitle) || { department: deptName, count: 0 };
          newDesignationCounts.set(designationTitle, { department: deptName, count: existing.count + 1 });
          const msg = `Designation '${designationTitle}' does not exist and will be automatically created upon import.`;
          warnings.push({ row_number: rowNum, column: 'Designation', field: 'designation', code: 'NEW_DESIGNATION_DETECTED', message: msg, severity: 'WARNING', value: designationTitle });
          rowWarnings.push(msg);
        }
      }

      // 8. Manager Email Check
      if (managerEmail) {
        managerRelationshipsCount++;
        const lowerMgrEmail = managerEmail.toLowerCase();
        const lowerEmpEmail = email.toLowerCase();

        // Check self-reporting
        if (lowerMgrEmail === lowerEmpEmail) {
          const msg = `Self-reporting invalid: Employee email '${email}' cannot be set as their own manager.`;
          errors.push({ row_number: rowNum, column: 'Manager Email', field: 'manager_email', code: 'SELF_REPORTING_ERROR', message: msg, severity: 'ERROR', value: managerEmail });
          rowErrors.push(msg);
        } else {
          fileReportingMap.set(lowerEmpEmail, lowerMgrEmail);

          // Check if manager exists in DB or in import file
          const inDb = dbEmailMap.has(lowerMgrEmail);
          const inFile = fileEmailsSet.has(lowerMgrEmail);

          if (!inDb && !inFile) {
            const msg = `Manager email '${managerEmail}' was not found in the database or in this import file.`;
            errors.push({ row_number: rowNum, column: 'Manager Email', field: 'manager_email', code: 'UNKNOWN_MANAGER_EMAIL', message: msg, severity: 'ERROR', value: managerEmail });
            rowErrors.push(msg);
          }
        }
      }

      // 9. Employment Type Check
      let employmentType = 'Full-time';
      if (employmentTypeRaw) {
        const normType = employmentTypeRaw.toLowerCase().replace(/[\s_]/g, '-');
        if (VALID_EMPLOYMENT_TYPES.includes(normType) || VALID_EMPLOYMENT_TYPES.includes(employmentTypeRaw.toLowerCase())) {
          employmentType = employmentTypeRaw;
        } else {
          const msg = `Invalid Employment Type '${employmentTypeRaw}'. Standard values are: Full-time, Part-time, Contractor, Intern, Consultant.`;
          errors.push({ row_number: rowNum, column: 'Employment Type', field: 'employment_type', code: 'INVALID_EMPLOYMENT_TYPE', message: msg, severity: 'ERROR', value: employmentTypeRaw });
          rowErrors.push(msg);
        }
      }

      // 10. Status Check
      let status = 'Active';
      let isActive = true;
      if (statusRaw) {
        const normStatus = statusRaw.toLowerCase();
        if (VALID_STATUS_VALUES.includes(normStatus)) {
          status = statusRaw.charAt(0).toUpperCase() + statusRaw.slice(1);
          isActive = normStatus === 'active' || normStatus === 'on leave';
        } else {
          const msg = `Invalid Status value '${statusRaw}'. Allowed values: Active, Inactive, On Leave, Suspended, Terminated.`;
          errors.push({ row_number: rowNum, column: 'Status', field: 'status', code: 'INVALID_STATUS', message: msg, severity: 'ERROR', value: statusRaw });
          rowErrors.push(msg);
        }
      }

      // 11. Joining Date Validation
      let joiningDate = new Date().toISOString().split('T')[0];
      if (joiningDateRaw) {
        const parsedDate = new Date(joiningDateRaw);
        if (isNaN(parsedDate.getTime())) {
          const msg = `Invalid Joining Date format '${joiningDateRaw}'. Expected format YYYY-MM-DD.`;
          errors.push({ row_number: rowNum, column: 'Joining Date', field: 'joining_date', code: 'INVALID_DATE_FORMAT', message: msg, severity: 'ERROR', value: joiningDateRaw });
          rowErrors.push(msg);
        } else {
          joiningDate = parsedDate.toISOString().split('T')[0];
        }
      }

      const isValid = rowErrors.length === 0;

      processedRows.push({
        ...raw,
        row_number: rowNum,
        employee_id: empCode,
        first_name: firstName,
        last_name: lastName,
        email,
        phone,
        department: deptName,
        team: teamName,
        designation: designationTitle,
        manager_email: managerEmail,
        employment_type: employmentType,
        joining_date: joiningDate,
        location,
        status,
        organization: orgName,
        _isValid: isValid,
        _errors: rowErrors,
        _warnings: rowWarnings
      });

      if (isValid) {
        parsedRecords.push({
          row_number: rowNum,
          employee_code: empCode || `EMP-${1000 + i}`,
          first_name: firstName,
          last_name: lastName,
          full_name: `${firstName} ${lastName}`.trim(),
          email,
          phone: phone || null,
          department_name: deptName || null,
          team_name: teamName || null,
          designation_title: designationTitle || null,
          manager_email: managerEmail || null,
          employment_type: employmentType,
          joining_date: joiningDate,
          location: location || 'Remote',
          status,
          is_active: isActive,
          organization_name: orgName || null
        });
      }
    }

    // 12. Check Circular Reporting Loops
    // Build combined hierarchy graph (File + DB)
    fileReportingMap.forEach((mgrEmail, empEmail) => {
      let currentMgr: string | undefined = mgrEmail;
      const visited = new Set<string>([empEmail]);

      while (currentMgr) {
        if (visited.has(currentMgr)) {
          // Circular loop detected!
          const cycleStr = Array.from(visited).concat(currentMgr).join(' -> ');
          // Find row numbers involved
          rows.forEach((r, idx) => {
            const rNum = r.row_number || idx + 1;
            const rEmail = String(r.email || r['Email'] || '').trim().toLowerCase();
            if (visited.has(rEmail)) {
              errors.push({
                row_number: rNum,
                column: 'Manager Email',
                field: 'manager_email',
                code: 'CIRCULAR_REPORTING_DETECTED',
                message: `Circular reporting relationship detected in management chain: ${cycleStr}`,
                severity: 'ERROR',
                value: rEmail
              });
            }
          });
          break;
        }
        visited.add(currentMgr);

        // Next manager in file or DB
        if (fileReportingMap.has(currentMgr)) {
          currentMgr = fileReportingMap.get(currentMgr);
        } else if (dbEmailMap.has(currentMgr)) {
          // Check DB manager
          const dbUserId = dbEmailMap.get(currentMgr);
          const dbUser = existingUsers.find(u => u.id === dbUserId);
          const dbMgrUser = dbUser?.manager_id ? existingUsers.find(u => u.id === dbUser.manager_id) : null;
          currentMgr = dbMgrUser?.email ? dbMgrUser.email.toLowerCase() : undefined;
        } else {
          currentMgr = undefined;
        }
      }
    });

    // Format new entities summary
    const newDeptsSummary = Array.from(newDeptCounts.entries()).map(([name, count]) => ({ name, count }));
    const newTeamsSummary = Array.from(newTeamCounts.entries()).map(([name, data]) => ({ name, department: data.department, count: data.count }));
    const newDesigSummary = Array.from(newDesignationCounts.entries()).map(([name, data]) => ({ name, department: data.department, count: data.count }));

    const errorRowsCount = processedRows.filter(r => !r._isValid).length;
    const warningRowsCount = processedRows.filter(r => r._warnings.length > 0).length;
    const criticalErrorCount = errors.filter(e => e.severity === 'ERROR').length;

    const summary: ValidationSummary = {
      total_records: rows.length,
      valid_records_count: rows.length - errorRowsCount,
      invalid_records_count: errorRowsCount,
      warning_records_count: warningRowsCount,
      error_count: errors.length,
      warning_count: warnings.length,
      new_departments: newDeptsSummary,
      new_teams: newTeamsSummary,
      new_designations: newDesigSummary,
      manager_relationships_count: managerRelationshipsCount,
      can_import: criticalErrorCount === 0 && rows.length > 0
    };

    return {
      summary,
      errors,
      warnings,
      rows: processedRows,
      parsed_records: parsedRecords
    };
  }
}

export const workforceImportValidator = new WorkforceImportValidator();
