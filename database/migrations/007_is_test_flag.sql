-- Migration 007: is_test flag (additive only)
-- Date: 2026-12-05
-- Purpose: one database serves live and test traffic. Rows created by Stripe
-- sandbox (livemode=false) checkouts are flagged so public pages and metrics
-- can exclude them. Admin views still show everything.
--
-- Safe to re-run. Adds nullable-free boolean columns with a default, so
-- existing rows become is_test = false and no existing query changes.
-- Applied automatically on first use by apps/console-proxy/lib/ensure-schema.js
-- and the marketing app (lib/ensure-schema.ts). Backup: Neon point-in-time restore.

ALTER TABLE IF EXISTS regulator.tenants
  ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE IF EXISTS regulator.payment_events
  ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_tenants_is_test
  ON regulator.tenants(id) WHERE is_test = true;

COMMENT ON COLUMN regulator.tenants.is_test IS 'true when created by Stripe sandbox (test) traffic; hidden from public pages and metrics';
COMMENT ON COLUMN regulator.payment_events.is_test IS 'true when the Stripe event had livemode=false';
