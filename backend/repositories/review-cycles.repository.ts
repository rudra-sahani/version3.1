import { query } from './pg-client.js';
import { v4 as uuidv4 } from 'uuid';

export interface DbReviewCycleDefinition {
  id: string;
  name: string;
  description?: string | null;
  review_type: 'ANNUAL' | 'QUARTERLY' | 'MONTHLY' | 'PROBATION' | 'PROMOTION' | 'CUSTOM';
  scope_type: 'ORGANIZATION' | 'DEPARTMENTS' | 'TEAMS' | 'EMPLOYEES';
  target_department_ids: string[];
  target_team_ids: string[];
  target_user_ids: string[];
  start_date: string;
  self_review_deadline?: string | null;
  peer_review_deadline?: string | null;
  manager_review_deadline?: string | null;
  ai_processing_window?: string | null;
  final_approval_deadline?: string | null;
  feedback_sources: string[];
  reviewer_assignments?: Record<string, any>;
  status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'CLOSED' | 'ARCHIVED';
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export class ReviewCyclesRepository {
  async findAll(): Promise<DbReviewCycleDefinition[]> {
    const res = await query('SELECT * FROM review_cycle_definitions ORDER BY created_at DESC');
    return res.rows.map(r => this.mapRowToCycleDefinition(r));
  }

  async findById(id: string): Promise<DbReviewCycleDefinition | null> {
    const res = await query('SELECT * FROM review_cycle_definitions WHERE id = $1', [id]);
    if (res.rows.length === 0) return null;
    return this.mapRowToCycleDefinition(res.rows[0]);
  }

  async create(data: Omit<DbReviewCycleDefinition, 'id' | 'created_at' | 'updated_at'> & { id?: string }, client?: any): Promise<DbReviewCycleDefinition> {
    const exec = client ? client.query.bind(client) : query;
    const id = data.id || uuidv4();
    const now = new Date().toISOString();

    const res = await exec(
      `INSERT INTO review_cycle_definitions (
        id, name, description, review_type, scope_type,
        target_department_ids, target_team_ids, target_user_ids,
        start_date, self_review_deadline, peer_review_deadline,
        manager_review_deadline, ai_processing_window, final_approval_deadline,
        feedback_sources, reviewer_assignments, status, created_by,
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      RETURNING *`,
      [
        id,
        data.name,
        data.description || null,
        data.review_type,
        data.scope_type,
        JSON.stringify(data.target_department_ids || []),
        JSON.stringify(data.target_team_ids || []),
        JSON.stringify(data.target_user_ids || []),
        data.start_date,
        data.self_review_deadline || null,
        data.peer_review_deadline || null,
        data.manager_review_deadline || null,
        data.ai_processing_window || null,
        data.final_approval_deadline || null,
        JSON.stringify(data.feedback_sources || []),
        JSON.stringify(data.reviewer_assignments || {}),
        data.status || 'DRAFT',
        data.created_by || null,
        now,
        now
      ]
    );

    return this.mapRowToCycleDefinition(res.rows[0]);
  }

  async update(id: string, data: Partial<DbReviewCycleDefinition>, client?: any): Promise<DbReviewCycleDefinition | null> {
    const exec = client ? client.query.bind(client) : query;
    const existing = await this.findById(id);
    if (!existing) return null;

    const updated = { ...existing, ...data, updated_at: new Date().toISOString() };

    const res = await exec(
      `UPDATE review_cycle_definitions SET
        name = $1,
        description = $2,
        review_type = $3,
        scope_type = $4,
        target_department_ids = $5,
        target_team_ids = $6,
        target_user_ids = $7,
        start_date = $8,
        self_review_deadline = $9,
        peer_review_deadline = $10,
        manager_review_deadline = $11,
        ai_processing_window = $12,
        final_approval_deadline = $13,
        feedback_sources = $14,
        reviewer_assignments = $15,
        status = $16,
        updated_at = $17
      WHERE id = $18
      RETURNING *`,
      [
        updated.name,
        updated.description || null,
        updated.review_type,
        updated.scope_type,
        JSON.stringify(updated.target_department_ids || []),
        JSON.stringify(updated.target_team_ids || []),
        JSON.stringify(updated.target_user_ids || []),
        updated.start_date,
        updated.self_review_deadline || null,
        updated.peer_review_deadline || null,
        updated.manager_review_deadline || null,
        updated.ai_processing_window || null,
        updated.final_approval_deadline || null,
        JSON.stringify(updated.feedback_sources || []),
        JSON.stringify(updated.reviewer_assignments || {}),
        updated.status,
        updated.updated_at,
        id
      ]
    );

    return this.mapRowToCycleDefinition(res.rows[0]);
  }

  async updateStatus(id: string, status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'CLOSED' | 'ARCHIVED'): Promise<DbReviewCycleDefinition | null> {
    const res = await query(
      `UPDATE review_cycle_definitions SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [status, id]
    );
    if (res.rows.length === 0) return null;
    return this.mapRowToCycleDefinition(res.rows[0]);
  }

  async getIndividualReviewsForCycle(cycleDefinitionId: string): Promise<any[]> {
    const res = await query(
      `SELECT rc.*, u.full_name as employee_name, u.email as employee_email,
              m.full_name as manager_name, m.email as manager_email,
              d.name as department_name, t.name as team_name
       FROM review_cycles rc
       JOIN users u ON rc.employee_id = u.id
       LEFT JOIN users m ON rc.manager_id = m.id
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN teams t ON u.team_id = t.id
       WHERE rc.cycle_definition_id = $1
       ORDER BY u.full_name ASC`,
      [cycleDefinitionId]
    );
    return res.rows;
  }

  private mapRowToCycleDefinition(row: any): DbReviewCycleDefinition {
    const parseJson = (val: any) => {
      if (typeof val === 'string') {
        try { return JSON.parse(val); } catch { return []; }
      }
      return val || [];
    };

    return {
      id: row.id,
      name: row.name,
      description: row.description,
      review_type: row.review_type,
      scope_type: row.scope_type,
      target_department_ids: parseJson(row.target_department_ids),
      target_team_ids: parseJson(row.target_team_ids),
      target_user_ids: parseJson(row.target_user_ids),
      start_date: row.start_date ? new Date(row.start_date).toISOString().split('T')[0] : '',
      self_review_deadline: row.self_review_deadline ? new Date(row.self_review_deadline).toISOString().split('T')[0] : null,
      peer_review_deadline: row.peer_review_deadline ? new Date(row.peer_review_deadline).toISOString().split('T')[0] : null,
      manager_review_deadline: row.manager_review_deadline ? new Date(row.manager_review_deadline).toISOString().split('T')[0] : null,
      ai_processing_window: row.ai_processing_window ? new Date(row.ai_processing_window).toISOString().split('T')[0] : null,
      final_approval_deadline: row.final_approval_deadline ? new Date(row.final_approval_deadline).toISOString().split('T')[0] : null,
      feedback_sources: parseJson(row.feedback_sources),
      reviewer_assignments: typeof row.reviewer_assignments === 'string' ? parseJson(row.reviewer_assignments) : (row.reviewer_assignments || {}),
      status: row.status,
      created_by: row.created_by,
      created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString()
    };
  }
}

export const reviewCyclesRepository = new ReviewCyclesRepository();
