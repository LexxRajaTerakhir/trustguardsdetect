import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { categories, rules, scenarios as baseScenarios } from "./seed-data";
import { practiceScenarios } from "./seed-practice";

const scenarios = [...baseScenarios, ...practiceScenarios];

const prisma = new PrismaClient();

async function seedCategories() {
  for (const c of categories) {
    // update kosong: tidak menimpa perubahan yang sudah dibuat admin
    await prisma.scamCategory.upsert({ where: { slug: c.slug }, create: c, update: {} });
  }
  console.log(`✓ kategori: ${categories.length}`);
}

async function seedRules() {
  for (const r of rules) {
    await prisma.detectionRule.upsert({ where: { name: r.name }, create: r, update: {} });
  }
  console.log(`✓ aturan deteksi: ${rules.length}`);
}

async function seedScenarios() {
  const cats = new Map((await prisma.scamCategory.findMany()).map((c) => [c.slug, c.id]));
  let created = 0;
  for (const s of scenarios) {
    const exists = await prisma.challengeScenario.findFirst({ where: { title: s.title } });
    if (exists) continue;
    const categoryId = cats.get(s.category);
    if (!categoryId) throw new Error(`Kategori ${s.category} tidak ditemukan`);
    await prisma.challengeScenario.create({
      data: {
        title: s.title,
        description: s.description,
        categoryId,
        difficulty: s.difficulty,
        explanation: s.explanation,
        options: { create: s.options.map((o, i) => ({ text: o.text, isCorrect: o.isCorrect, feedback: o.feedback ?? null, position: i })) },
      },
    });
    created++;
  }
  console.log(`✓ skenario challenge: ${created} baru (total seed ${scenarios.length})`);
}

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("• admin: dilewati (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD kosong). Gunakan `npm run admin:create`.");
    return;
  }
  if (password.length < 10 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error("SEED_ADMIN_PASSWORD harus 10–72 karakter dan memuat huruf serta angka.");
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`• admin: ${email} sudah ada, tidak diubah.`);
    return;
  }
  await prisma.user.create({
    data: {
      name: process.env.SEED_ADMIN_NAME?.trim() || "Administrator",
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: "ADMIN",
      progress: { create: {} },
    },
  });
  console.log(`✓ admin pertama dibuat: ${email}`);
}

async function main() {
  await seedCategories();
  await seedRules();
  await seedScenarios();
  await seedAdmin();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
