/**
 * Prisma select projection that guarantees password hashes are never returned.
 */
export const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  organizationId: true,
  createdAt: true,
  updatedAt: true,
};
