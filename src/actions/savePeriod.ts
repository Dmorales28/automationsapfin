import { action } from '@uibakery/data';

function savePeriod() {
  return action('savePeriod', 'SQL', {
    datasourceName: 'Financial DB',
    query: `
      INSERT INTO financial_periods
        (period_key, label, year, month, file_name, uploaded_at, rest_raw_url, trabajo_data_url, matriz_data_url)
      VALUES
        (
          {{params.periodKey}},
          {{params.label}},
          {{params.year}},
          {{params.month}},
          {{params.fileName}},
          NOW(),
          {{params.restRawUrl}},
          {{params.trabajoDataUrl}},
          {{params.matrizDataUrl}}
        )
      ON CONFLICT (period_key) DO UPDATE SET
        label            = EXCLUDED.label,
        year             = EXCLUDED.year,
        month            = EXCLUDED.month,
        file_name        = EXCLUDED.file_name,
        uploaded_at      = NOW(),
        rest_raw_url     = EXCLUDED.rest_raw_url,
        trabajo_data_url = EXCLUDED.trabajo_data_url,
        matriz_data_url  = EXCLUDED.matriz_data_url;
    `,
  });
}

export default savePeriod;
