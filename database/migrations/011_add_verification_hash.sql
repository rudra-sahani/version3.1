-- Migration: 011_add_verification_hash.sql
-- Description: Add verification_hash column to reports table for tamper-evident cryptographic auditing
-- Author: VeriReview Engineering

ALTER TABLE reports ADD COLUMN IF NOT EXISTS verification_hash TEXT;
