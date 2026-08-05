-- Migration: 008_workforce_import.sql
-- Description: Schema additions for Enterprise Workforce Bulk Import

CREATE TABLE IF NOT EXISTS workforce_import_jobs (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  imported_by UUID REFERENCES users(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  record_count INT DEFAULT 0,
  success_count INT DEFAULT 0,
  failure_count INT DEFAULT 0,
  duration_ms INT DEFAULT 0,
  created_departments_count INT DEFAULT 0,
  created_teams_count INT DEFAULT 0,
  created_designations_count INT DEFAULT 0,
  validation_report JSONB DEFAULT '{}'::jsonb,
  summary JSONB DEFAULT '{}'::jsonb,
  audit_id UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_import_jobs_org ON workforce_import_jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_import_jobs_user ON workforce_import_jobs(imported_by);
