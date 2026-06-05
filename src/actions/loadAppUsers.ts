import { action } from '@uibakery/data';

function loadAppUsers() {
  return action('loadAppUsers', 'SQL', {
    datasourceName: 'Financial DB',
    query: `
      SELECT id, name, email, role, status, invited_by_email, created_at
      FROM app_users
      ORDER BY created_at ASC;
    `,
  });
}

export default loadAppUsers;
