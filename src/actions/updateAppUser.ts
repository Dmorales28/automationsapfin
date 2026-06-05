import { action } from '@uibakery/data';

function updateAppUser() {
  return action('updateAppUser', 'SQL', {
    datasourceName: 'Financial DB',
    query: `
      UPDATE app_users
      SET role   = {{params.role}},
          status = {{params.status}}
      WHERE id = {{params.id}}::bigint;
    `,
  });
}

export default updateAppUser;
