import { action } from '@uibakery/data';

function deletePeriod() {
  return action('deletePeriod', 'SQL', {
    datasourceName: 'Financial DB',
    query: `
      DELETE FROM financial_periods
      WHERE period_key = {{params.periodKey}};
    `,
  });
}

export default deletePeriod;
