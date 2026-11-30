import { PrismaService } from '../prisma/prisma.service';

/**
 * Checks whether the given user ID currently has the ADMIN role in the database.
 */
export async function ztteam_isUserAdmin(
  prisma: PrismaService,
  userId?: string | null,
): Promise<boolean> {
  if (!userId) return false;
  const user = await prisma.ztteam_users.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  return user?.role === 'ADMIN';
}
