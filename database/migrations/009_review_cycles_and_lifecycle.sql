-- Migration: 009_review_cycles_and_lifecycle.sql
-- Description: Master Review Cycle Definitions, Scope, Timeline, and Review Lifecycle State Tracking
-- Author: VeriReview AI

CREATE TABLE IF NOT EXISTS review_cycle_definitions (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  review_type TEXT NOT NULL, -- ANNUAL, QUARTERLY, MONTHLY, PROBATION, PROMOTION, CUSTOM
  scope_type TEXT NOT NULL, -- ORGANIZATION, DEPARTMENTS, TEAMS, EMPLOYEES
  target_department_ids JSONB DEFAULT '[]'::jsonb,
  target_team_ids JSONB DEFAULT '[]'::jsonb,
  target_user_ids JSONB DEFAULT '[]'::jsonb,
  start_date DATE NOT NULL,
  self_review_deadline DATE,
  peer_review_deadline DATE,
  manager_review_deadline DATE,
  ai_processing_window DATE,
  final_approval_deadline DATE,
  feedback_sources JSONB DEFAULT '["SELF_ASSESSMENT", "PEER_FEEDBACK", "MANAGER_FEEDBACK", "GOALS", "PROJECT_OUTCOMES", "MEETING_NOTES"]'::jsonb,
  reviewer_assignments JSONB DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, ACTIVE, PAUSED, CLOSED, ARCHIVED
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE review_cycles
  ADD COLUMN IF NOT EXISTS cycle_definition_id UUID REFERENCES review_cycle_definitions(id),
  ADD COLUMN IF NOT EXISTS self_review_status TEXT DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS peer_review_status TEXT DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS manager_review_status TEXT DEFAULT 'PENDING';
