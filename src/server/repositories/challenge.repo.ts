import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ScenarioInput } from "@/lib/validation/challenge";

export const challengeRepo = {
  /** Skenario aktif untuk pengguna — kolom isCorrect & feedback sengaja tidak dikirim. */
  listActive: (f: { category?: string; difficulty?: "EASY" | "MEDIUM" | "HARD" }) =>
    prisma.challengeScenario.findMany({
      where: { isActive: true, category: { isActive: true }, ...(f.category ? { categoryId: f.category } : {}), ...(f.difficulty ? { difficulty: f.difficulty } : {}) },
      select: {
        id: true,
        title: true,
        description: true,
        difficulty: true,
        category: { select: { id: true, name: true } },
        options: { select: { id: true, text: true }, orderBy: { position: "asc" } },
      },
      orderBy: [{ difficulty: "asc" }, { createdAt: "asc" }],
    }),

  countActive: () => prisma.challengeScenario.count({ where: { isActive: true } }),

  findWithOptions: (id: string) =>
    prisma.challengeScenario.findFirst({ where: { id, isActive: true }, include: { options: { orderBy: { position: "asc" } } } }),

  solvedScenarioIds: async (userId: string) => {
    const rows = await prisma.challengeAttempt.findMany({ where: { userId, isCorrect: true }, distinct: ["scenarioId"], select: { scenarioId: true } });
    return rows.map((r) => r.scenarioId);
  },

  hasRewardedAttempt: async (userId: string, scenarioId: string) =>
    (await prisma.challengeAttempt.count({ where: { userId, scenarioId, xpAwarded: { gt: 0 } } })) > 0,

  createAttempt: (data: Prisma.ChallengeAttemptUncheckedCreateInput) => prisma.challengeAttempt.create({ data }),

  async listAttempts(userId: string, page: number, pageSize: number) {
    const where = { userId };
    const [items, total] = await Promise.all([
      prisma.challengeAttempt.findMany({
        where,
        select: {
          id: true,
          isCorrect: true,
          xpAwarded: true,
          createdAt: true,
          scenario: { select: { id: true, title: true, difficulty: true, category: { select: { name: true } } } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.challengeAttempt.count({ where }),
    ]);
    return { items, total };
  },

  // ── Admin ──
  listAdmin: () =>
    prisma.challengeScenario.findMany({
      include: { category: { select: { id: true, name: true } }, options: { orderBy: { position: "asc" } }, _count: { select: { attempts: true } } },
      orderBy: { createdAt: "desc" },
    }),

  findAdmin: (id: string) => prisma.challengeScenario.findUnique({ where: { id }, include: { options: { orderBy: { position: "asc" } } } }),

  createScenario: (input: ScenarioInput) =>
    prisma.challengeScenario.create({
      data: {
        title: input.title,
        description: input.description,
        categoryId: input.categoryId,
        difficulty: input.difficulty,
        explanation: input.explanation,
        isActive: input.isActive,
        options: { create: input.options.map((o, i) => ({ text: o.text, isCorrect: o.isCorrect, feedback: o.feedback ?? null, position: i })) },
      },
    }),

  /** Diff-update opsi supaya riwayat attempt (optionId) tidak hilang untuk opsi yang dipertahankan. */
  updateScenario: (id: string, input: ScenarioInput, existingIds: string[]) =>
    prisma.$transaction(async (tx) => {
      const keepIds = input.options.map((o) => o.id).filter((x): x is string => !!x && existingIds.includes(x));
      await tx.challengeOption.deleteMany({ where: { scenarioId: id, id: { notIn: keepIds } } });
      for (const [i, o] of input.options.entries()) {
        const data = { text: o.text, isCorrect: o.isCorrect, feedback: o.feedback ?? null, position: i };
        if (o.id && existingIds.includes(o.id)) await tx.challengeOption.update({ where: { id: o.id }, data });
        else await tx.challengeOption.create({ data: { ...data, scenarioId: id } });
      }
      return tx.challengeScenario.update({
        where: { id },
        data: { title: input.title, description: input.description, categoryId: input.categoryId, difficulty: input.difficulty, explanation: input.explanation, isActive: input.isActive },
      });
    }),

  deleteScenario: (id: string) => prisma.challengeScenario.delete({ where: { id } }),
};
