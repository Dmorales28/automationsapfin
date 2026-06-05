-- Create financial_periods table to persist Excel uploads across sessions and users
CREATE TABLE financial_periods (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  period_key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  year INT NOT NULL,
  month INT NOT NULL,
  file_name TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  rest_raw JSONB NOT NULL DEFAULT '[]',
  trabajo_data JSONB NOT NULL DEFAULT '[]',
  matriz_data JSONB NOT NULL DEFAULT '[]'
);

CREATE INDEX idx_financial_periods_period_key ON financial_periods (period_key);
CREATE INDEX idx_financial_periods_year_month ON financial_periods (year, month);
