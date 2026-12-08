import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const publicSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  autoSaveScans: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export const userRepo = {
  findByEmail: (email: string) => prisma.user.findUnique({ where: { email }, select: { id: true } }),

  findPublic: (id: string) => prisma.user.findUnique({ where: { id }, select: publicSelect }),

  getPasswordHash: (id: string) => prisma.user.findUnique({ where: { id }, select: { passwordHash: true } }),

  createWithProgress: (data: { name: string; email: string; passwordHash: string }) =>
    prisma.user.create({
      data: { ...data, role: "USER", progress: { create: {} } },
      select: { id: true, name: true, email: true },
    }),

  update: (id: string, data: Prisma.UserUpdateInput) => prisma.user.update({ where: { id }, data, select: publicSelect }),

  async listAdmin(f: { q?: string; role?: "USER" | "ADMIN"; status?: "ACTIVE" | "SUSPENDED"; page: number; pageSize: number }) {
    const where: Prisma.UserWhereInput = {
      ...(f.role ? { role: f.role } : {}),
      ...(f.status ? { status: f.status } : {}),
      ...(f.q ? { OR: [{ name: { contains: f.q } }, { email: { contains: f.q } }] } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: { ...publicSelect, _count: { select: { scans: true, reports: true, attempts: true } }, progress: { select: { xp: true, level: true } } },
        orderBy: { createdAt: "desc" },
        skip: (f.page - 1) * f.pageSize,
        take: f.pageSize,
      }),
      prisma.user.count({ where }),
    ]);
    return { items, total };
  },

  detailAdmin: (id: string) =>
    prisma.user.findUnique({
      where: { id },
      select: {
        ...publicSelect,
        _count: { select: { scans: true, reports: true, attempts: true, achievements: true } },
        progress: { select: { xp: true, level: true } },
      },
    }),

  countAdmins: () => prisma.user.count({ where: { role: "ADMIN", status: "ACTIVE" } }),
};
