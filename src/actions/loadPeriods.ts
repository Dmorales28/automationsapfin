import { action } from '@uibakery/data';

function loadPeriods() {
  return action('loadPeriods', 'SQL', {
    datasourceName: 'Financial DB',
    query: `
      SELECT
        id,
        period_key,
        label,
        year,
        month,
        file_name,
        uploaded_at,
        rest_raw_url,
        trabajo_data_url,
        matriz_data_url
      FROM financial_periods
      ORDER BY year ASC, month ASC;
    `,
  });
}

export default loadPeriods;
