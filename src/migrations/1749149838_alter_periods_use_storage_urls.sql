-- Replace large JSONB columns with storage URL references
ALTER TABLE financial_periods
  DROP COLUMN IF EXISTS rest_raw,
  DROP COLUMN IF EXISTS trabajo_data,
  DROP COLUMN IF EXISTS matriz_data,
  ADD COLUMN rest_raw_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN trabajo_data_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN matriz_data_url TEXT NOT NULL DEFAULT '';
