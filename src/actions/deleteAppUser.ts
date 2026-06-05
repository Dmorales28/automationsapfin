import { action } from '@uibakery/data';

function deleteAppUser() {
  return action('deleteAppUser', 'SQL', {
    datasourceName: 'Financial DB',
    query: `
      DELETE FROM app_users WHERE id = {{params.id}}::bigint;
    `,
  });
}

export default deleteAppUser;
