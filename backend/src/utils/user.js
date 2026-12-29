export const toSafeUser = ({ password, ...user }) => user;

export const toPublicUser = ({ user_id, name, role, verification_status }) => ({
  user_id,
  name,
  role,
  verification_status,
});
