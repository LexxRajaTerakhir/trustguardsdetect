import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { categories, scenarios as base } from "../prisma/seed-data";
import { practiceScenarios } from "../prisma/seed-practice";
import { buildSession, shuffle } from "../src/lib/practice";
import { challengeQuerySchema, scenarioInputSchema } from "../src/lib/validation/challenge";

const all = [...base, ...practiceScenarios];
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("pengacakan latihan", () => {
  const items = Array.from({ length: 20 }, (_, i) => ({ id: i, options: [1, 2, 3, 4] }));
  it("tidak mengubah array asal dan tidak kehilangan elemen", () => {
    const src = [1, 2, 3, 4, 5];
    const out = shuffle(src, seeded(7));
    assert.deepEqual(src, [1, 2, 3, 4, 5]);
    assert.deepEqual([...out].sort(), src);
  });
  it("mengambil sejumlah soal unik dan mengacak pilihan", () => {
    const s = buildSession(items, 5, seeded(3));
    assert.equal(s.length, 5);
    assert.equal(new Set(s.map((x) => x.id)).size, 5);
    for (const x of s) assert.deepEqual([...x.options].sort(), [1, 2, 3, 4]);
    assert.deepEqual(items[0].options, [1, 2, 3, 4]);
  });
  it("tanpa jumlah = semua soal; jumlah berlebih tidak menggandakan", () => {
    assert.equal(buildSession(items).length, 20);
    assert.equal(buildSession(items, 99).length, 20);
  });
  it("hasil berbeda antar sesi", () => {
    assert.notDeepEqual(buildSession(items, 20, seeded(1)).map((x) => x.id), buildSession(items, 20, seeded(99)).map((x) => x.id));
  });
});

describe("bank soal", () => {
  it("jumlah soal tambahan memadai dan judul unik", () => {
    assert.ok(practiceScenarios.length >= 30);
    assert.equal(new Set(all.map((s) => s.title)).size, all.length);
  });
  it("setiap soal lolos validasi admin, punya satu jawaban benar, dan kategorinya ada", () => {
    const slugs = new Set(categories.map((c) => c.slug));
    for (const s of all) {
      assert.ok(slugs.has(s.category), s.title);
      const r = scenarioInputSchema.safeParse({ ...s, categoryId: "kategori", isActive: true });
      assert.ok(r.success, `${s.title}: ${r.success ? "" : r.error.message}`);
      assert.equal(new Set(s.options.map((o) => o.text)).size, s.options.length, s.title);
    }
  });
  it("jawaban salah selalu punya umpan balik", () => {
    for (const s of practiceScenarios) for (const o of s.options) if (!o.isCorrect) assert.ok(o.feedback, s.title);
  });
  it("validasi parameter random", () => {
    assert.equal(challengeQuerySchema.parse({ random: "5" }).random, 5);
    assert.equal(challengeQuerySchema.safeParse({ random: "0" }).success, false);
    assert.equal(challengeQuerySchema.safeParse({ random: "51" }).success, false);
  });
});
