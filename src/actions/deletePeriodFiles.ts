import { action } from '@uibakery/data';

function deletePeriodFiles() {
  return action('deletePeriodFiles', 'HTTP', {
    datasourceName: 'Financial Storage',
    options: {
      method: 'DELETE',
      url: '/{{params.key}}',
      queryParams: {},
      headers: {},
    },
  });
}

export default deletePeriodFiles;
