import type { z } from "zod";
import { ApiError } from "@/server/http";
import { ruleRepo } from "@/server/repositories/rule.repo";
import { challengeRepo } from "@/server/repositories/challenge.repo";
import { categoryRepo } from "@/server/repositories/report.repo";
import type { ruleInputSchema, categoryInputSchema } from "@/lib/validation/admin";
import type { ScenarioInput } from "@/lib/validation/challenge";
import { logAdminAction } from "./activity.service";

type Admin = { id: string };
type RuleInput = z.output<typeof ruleInputSchema>;
type CategoryInput = z.output<typeof categoryInputSchema>;

// ───── Detection rules ─────
export const listRules = (f: { q?: string; category?: string; active?: boolean }) => ruleRepo.listAdmin(f);

export async function createRule(admin: Admin, req: Request, input: RuleInput) {
  const rule = await ruleRepo.create({ ...input, pattern: input.pattern.trim() });
  await logAdminAction(admin.id, req, "RULE_CREATED", "DetectionRule", rule.id, { name: rule.name });
  return rule;
}

export async function updateRule(admin: Admin, req: Request, id: string, data: RuleInput | { isActive: boolean }) {
  const existing = await ruleRepo.findById(id);
  if (!existing) throw new ApiError(404, "NOT_FOUND", "Aturan tidak ditemukan.");
  if ("name" in data) {
    const rule = await ruleRepo.update(id, { ...data, pattern: data.pattern.trim() });
    await logAdminAction(admin.id, req, "RULE_UPDATED", "DetectionRule", id, { name: rule.name });
    return rule;
  }
  const rule = await ruleRepo.update(id, { isActive: data.isActive });
  await logAdminAction(admin.id, req, data.isActive ? "RULE_ENABLED" : "RULE_DISABLED", "DetectionRule", id, { name: existing.name });
  return rule;
}

export async function deleteRule(admin: Admin, req: Request, id: string) {
  const existing = await ruleRepo.findById(id);
  if (!existing) throw new ApiError(404, "NOT_FOUND", "Aturan tidak ditemukan.");
  await ruleRepo.delete(id);
  await logAdminAction(admin.id, req, "RULE_DELETED", "DetectionRule", id, { name: existing.name });
}

// ───── Categories ─────
function slugify(name: string) {
  return name.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 60) || "kategori";
}

async function uniqueSlug(name: string) {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; await categoryRepo.slugExists(slug); i++) slug = `${base}-${i}`;
  return slug;
}

export const listCategories = () => categoryRepo.listAdmin();

export async function createCategory(admin: Admin, req: Request, input: CategoryInput) {
  const cat = await categoryRepo.create({ name: input.name, description: input.description || null, isActive: input.isActive, slug: await uniqueSlug(input.name) });
  await logAdminAction(admin.id, req, "CATEGORY_CREATED", "ScamCategory", cat.id, { name: cat.name });
  return cat;
}

export async function updateCategory(admin: Admin, req: Request, id: string, data: CategoryInput | { isActive: boolean }) {
  const existing = await categoryRepo.findById(id);
  if (!existing) throw new ApiError(404, "NOT_FOUND", "Kategori tidak ditemukan.");
  const patch = "name" in data ? { name: data.name, description: data.description || null, isActive: data.isActive } : { isActive: data.isActive };
  const cat = await categoryRepo.update(id, patch);
  await logAdminAction(admin.id, req, "CATEGORY_UPDATED", "ScamCategory", id, { name: cat.name, isActive: cat.isActive });
  return cat;
}

export async function deleteCategory(admin: Admin, req: Request, id: string) {
  const existing = await categoryRepo.findById(id);
  if (!existing) throw new ApiError(404, "NOT_FOUND", "Kategori tidak ditemukan.");
  if (existing._count.reports > 0 || existing._count.scenarios > 0) {
    throw new ApiError(409, "IN_USE", "Kategori masih dipakai laporan atau skenario. Nonaktifkan saja kategori ini.");
  }
  await categoryRepo.delete(id);
  await logAdminAction(admin.id, req, "CATEGORY_DELETED", "ScamCategory", id, { name: existing.name });
}

// ───── Challenge scenarios ─────
export const listScenarios = () => challengeRepo.listAdmin();

async function assertCategory(id: string) {
  const cat = await categoryRepo.findById(id);
  if (!cat) throw new ApiError(422, "INVALID_CATEGORY", "Kategori tidak valid.", { fieldErrors: { categoryId: ["Kategori tidak valid"] } });
}

export async function createScenario(admin: Admin, req: Request, input: ScenarioInput) {
  await assertCategory(input.categoryId);
  const s = await challengeRepo.createScenario(input);
  await logAdminAction(admin.id, req, "CHALLENGE_CREATED", "ChallengeScenario", s.id, { title: s.title });
  return s;
}

export async function updateScenario(admin: Admin, req: Request, id: string, input: ScenarioInput) {
  const existing = await challengeRepo.findAdmin(id);
  if (!existing) throw new ApiError(404, "NOT_FOUND", "Skenario tidak ditemukan.");
  await assertCategory(input.categoryId);
  const s = await challengeRepo.updateScenario(id, input, existing.options.map((o) => o.id));
  await logAdminAction(admin.id, req, "CHALLENGE_UPDATED", "ChallengeScenario", id, { title: s.title });
  return s;
}

export async function deleteScenario(admin: Admin, req: Request, id: string) {
  const existing = await challengeRepo.findAdmin(id);
  if (!existing) throw new ApiError(404, "NOT_FOUND", "Skenario tidak ditemukan.");
  await challengeRepo.deleteScenario(id);
  await logAdminAction(admin.id, req, "CHALLENGE_DELETED", "ChallengeScenario", id, { title: existing.title });
}
