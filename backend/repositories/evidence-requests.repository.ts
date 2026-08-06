import { query } from './pg-client.js';

export interface DbEvidenceRequest {
  id: string;
  review_id: string;
  claim_id?: string | null;
  requested_by?: string;
  target_role?: string;
  target_user_id?: string | null;
  note: string;
  status: 'PENDING' | 'FULFILLED' | 'CANCELLED';
  created_at?: string;
  updated_at?: string;
}

export class EvidenceRequestsRepository {
  async create(req: DbEvidenceRequest, client?: any): Promise<DbEvidenceRequest> {
    const exec = client ? client.query.bind(client) : query;
    const res = await exec(
      `INSERT INTO evidence_requests (id, review_id, claim_id, requested_by, target_role, target_user_id, note, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
       RETURNING *`,
      [
        req.id,
        req.review_id,
        req.claim_id || null,
        req.requested_by || 'Planner',
        req.target_role || 'MANAGER',
        req.target_user_id || null,
        req.note,
        req.status || 'PENDING'
      ]
    );
    const row = res.rows[0];
    return {
      id: row.id,
      review_id: row.review_id,
      claim_id: row.claim_id,
      requested_by: row.requested_by,
      target_role: row.target_role,
      target_user_id: row.target_user_id,
      note: row.note,
      status: row.status,
      created_at: new Date(row.created_at).toISOString(),
      updated_at: new Date(row.updated_at).toISOString()
    };
  }

  async findByReviewId(reviewId: string): Promise<DbEvidenceRequest[]> {
    const res = await query('SELECT * FROM evidence_requests WHERE review_id = $1 ORDER BY created_at DESC', [reviewId]);
    return res.rows.map(row => ({
      id: row.id,
      review_id: row.review_id,
      claim_id: row.claim_id,
      requested_by: row.requested_by,
      target_role: row.target_role,
      target_user_id: row.target_user_id,
      note: row.note,
      status: row.status,
      created_at: new Date(row.created_at).toISOString(),
      updated_at: new Date(row.updated_at).toISOString()
    }));
  }

  async updateStatus(id: string, status: 'PENDING' | 'FULFILLED' | 'CANCELLED', client?: any): Promise<void> {
    const exec = client ? client.query.bind(client) : query;
    await exec('UPDATE evidence_requests SET status = $1, updated_at = NOW() WHERE id = $2', [status, id]);
  }
}

export const evidenceRequestsRepository = new EvidenceRequestsRepository();
