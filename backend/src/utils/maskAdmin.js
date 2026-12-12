export const maskAdminUser = (user) => {
  if (!user) return user;
  const plain = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  if (plain.role !== 'admin') return plain;

  return {
    ...plain,
    name: 'Platform Admin',
    department: 'Platform Administration',
    year: 'Administration',
    bio: 'Official Geeta University Platform Administrator account.',
    avatar: '/geeta-logo.png',
    verified: true,
  };
};
