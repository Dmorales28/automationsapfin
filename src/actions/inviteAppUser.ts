import { action } from '@uibakery/data';

function inviteAppUser() {
  return action('inviteAppUser', 'SQL', {
    datasourceName: 'Financial DB',
    query: `
      INSERT INTO app_users (name, email, role, status, invited_by_email)
      VALUES ({{params.name}}, {{params.email}}, {{params.role}}, 'active', {{params.invitedByEmail}})
      ON CONFLICT (email) DO UPDATE SET
        name             = EXCLUDED.name,
        role             = EXCLUDED.role,
        status           = 'active',
        invited_by_email = EXCLUDED.invited_by_email;
    `,
  });
}

export default inviteAppUser;
