import { query } from './pg-client.js';
import { v4 as uuidv4 } from 'uuid';

export interface WorkforceImportJobRecord {
  id: string;
  organization_id: string;
  imported_by: string;
  imported_by_name?: string;
  imported_by_email?: string;
  file_name: string;
  status: 'PENDING' | 'VALIDATING' | 'VALIDATED' | 'COMPLETED' | 'FAILED' | 'ROLLBACK';
  record_count: number;
  success_count: number;
  failure_count: number;
  duration_ms: number;
  created_departments_count: number;
  created_teams_count: number;
  created_designations_count: number;
  validation_report: any;
  summary: any;
  audit_id?: string | null;
  created_at: string;
  updated_at?: string;
}

export class WorkforceImportRepository {
  async create(job: {
    id?: string;
    organization_id: string;
    imported_by: string;
    file_name: string;
    status?: string;
    record_count?: number;
    success_count?: number;
    failure_count?: number;
    duration_ms?: number;
    created_departments_count?: number;
    created_teams_count?: number;
    created_designations_count?: number;
    validation_report?: any;
    summary?: any;
    audit_id?: string;
  }): Promise<WorkforceImportJobRecord> {
    const id = job.id || uuidv4();
    const sql = `
      INSERT INTO workforce_import_jobs (
        id, organization_id, imported_by, file_name, status,
        record_count, success_count, failure_count, duration_ms,
        created_departments_count, created_teams_count, created_designations_count,
        validation_report, summary, audit_id, created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, now(), now())
      RETURNING *
    `;

    const res = await query(sql, [
      id,
      job.organization_id,
      job.imported_by,
      job.file_name,
      job.status || 'PENDING',
      job.record_count || 0,
      job.success_count || 0,
      job.failure_count || 0,
      job.duration_ms || 0,
      job.created_departments_count || 0,
      job.created_teams_count || 0,
      job.created_designations_count || 0,
      JSON.stringify(job.validation_report || {}),
      JSON.stringify(job.summary || {}),
      job.audit_id || null
    ]);

    const created = await this.findById(res.rows[0].id);
    return created || this.mapRowToRecord(res.rows[0]);
  }

  async findById(id: string): Promise<WorkforceImportJobRecord | null> {
    const sql = `
      SELECT j.*,
             u.full_name as imported_by_name,
             u.email as imported_by_email
      FROM workforce_import_jobs j
      LEFT JOIN users u ON j.imported_by = u.id
      WHERE j.id = $1
    `;
    const res = await query(sql, [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToRecord(res.rows[0]);
  }

  async findAll(organizationId?: string): Promise<WorkforceImportJobRecord[]> {
    const conditions: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (organizationId) {
      conditions.push(`(j.organization_id = $${idx} OR j.organization_id IS NULL)`);
      values.push(organizationId);
      idx++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT j.*,
             u.full_name as imported_by_name,
             u.email as imported_by_email
      FROM workforce_import_jobs j
      LEFT JOIN users u ON j.imported_by = u.id
      ${whereClause}
      ORDER BY j.created_at DESC
    `;

    const res = await query(sql, values);
    return res.rows.map(row => this.mapRowToRecord(row));
  }

  async update(id: string, updates: Partial<WorkforceImportJobRecord>): Promise<WorkforceImportJobRecord | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let idx = 1;

    const allowed = [
      'status', 'record_count', 'success_count', 'failure_count',
      'duration_ms', 'created_departments_count', 'created_teams_count',
      'created_designations_count', 'validation_report', 'summary', 'audit_id'
    ];

    for (const key of allowed) {
      if ((updates as any)[key] !== undefined) {
        fields.push(`${key} = $${idx}`);
        const val = (updates as any)[key];
        values.push(typeof val === 'object' && val !== null ? JSON.stringify(val) : val);
        idx++;
      }
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = $${idx}`);
    values.push(new Date().toISOString());
    idx++;

    values.push(id);
    const sql = `UPDATE workforce_import_jobs SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
    const res = await query(sql, values);
    if (res.rows.length === 0) return null;
    return this.findById(id);
  }

  private mapRowToRecord(row: any): WorkforceImportJobRecord {
    let report = row.validation_report;
    if (typeof report === 'string') {
      try { report = JSON.parse(report); } catch (e) { report = {}; }
    }
    let sum = row.summary;
    if (typeof sum === 'string') {
      try { sum = JSON.parse(sum); } catch (e) { sum = {}; }
    }

    return {
      id: row.id,
      organization_id: row.organization_id,
      imported_by: row.imported_by,
      imported_by_name: row.imported_by_name || 'System Administrator',
      imported_by_email: row.imported_by_email || '',
      file_name: row.file_name,
      status: row.status,
      record_count: Number(row.record_count || 0),
      success_count: Number(row.success_count || 0),
      failure_count: Number(row.failure_count || 0),
      duration_ms: Number(row.duration_ms || 0),
      created_departments_count: Number(row.created_departments_count || 0),
      created_teams_count: Number(row.created_teams_count || 0),
      created_designations_count: Number(row.created_designations_count || 0),
      validation_report: report || {},
      summary: sum || {},
      audit_id: row.audit_id || null,
      created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : undefined
    };
  }
}

export const workforceImportRepository = new WorkforceImportRepository();
