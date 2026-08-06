-- Migration: 013_reports_generated_by.sql
-- Description: Add generated_by column to reports table for cross-model consensus tracking
-- Author: VeriReview AI

ALTER TABLE reports ADD COLUMN IF NOT EXISTS generated_by TEXT;
