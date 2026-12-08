import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { levelFromXp, levelProgress, xpRequiredForLevel, unlockedBadgeKeys, BADGES, XP } from "../src/lib/gamification";
import { redactSecrets } from "../src/lib/privacy";
import { SAFETY_GUIDES } from "../src/lib/safety-guides";

describe("gamification", () => {
  it("level naik sesuai ambang XP", () => {
    assert.equal(xpRequiredForLevel(2), 100);
    assert.equal(levelFromXp(0), 1);
    assert.equal(levelFromXp(99), 1);
    assert.equal(levelFromXp(100), 2);
    assert.equal(levelFromXp(300), 3);
  });
  it("progres level", () => {
    const p = levelProgress(150);
    assert.equal(p.level, 2);
    assert.equal(p.xpIntoLevel, 50);
    assert.equal(p.xpForNext, 200);
    assert.equal(p.percent, 25);
  });
  it("badge terbuka berdasarkan statistik", () => {
    const keys = unlockedBadgeKeys({ scans: 1, challengesSolved: 5, reports: 0, guidesCompleted: 0, level: 3, xp: 300 });
    assert.ok(keys.includes("first_scan") && keys.includes("solve_5") && keys.includes("level_3"));
    assert.ok(!keys.includes("first_report"));
    assert.equal(new Set(BADGES.map((b) => b.key)).size, BADGES.length);
  });
  it("batas harian XP terdefinisi", () => {
    assert.ok(XP.SCAN_DAILY_LIMIT > 0 && XP.REPORT_DAILY_LIMIT > 0);
  });
  it("guide_all selaras dengan jumlah panduan", () => {
    const b = BADGES.find((x) => x.key === "guide_all")!;
    assert.equal(b.target, SAFETY_GUIDES.length);
  });
});

describe("privacy", () => {
  it("menyamarkan OTP, password, dan nomor kartu", () => {
    const out = redactSecrets("Kode OTP saya 482913, password: Rahasia123 kartu 4111 1111 1111 1111");
    assert.ok(!out.includes("482913"));
    assert.ok(!out.includes("Rahasia123"));
    assert.ok(!out.includes("4111 1111 1111 1111"));
  });
  it("tidak merusak teks biasa", () => {
    assert.equal(redactSecrets("Ketemu jam 7 di kantor ya"), "Ketemu jam 7 di kantor ya");
  });
});
