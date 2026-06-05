import { action } from '@uibakery/data';

function uploadPeriodFile() {
  return action('uploadPeriodFile', 'HTTP', {
    datasourceName: 'Financial Storage',
    options: {
      method: 'PUT',
      url: '/{{params.key}}',
      bodyType: 'binary',
      queryParams: {},
      headers: {},
      body: `{
        data: {{params.file}},
        filename: {{params.file?.name || 'data.json'}},
        contentType: {{'application/json'}},
      }`,
    },
  });
}

export default uploadPeriodFile;
