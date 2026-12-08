import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { analyzeText, computeScore, levelFromScore, isSafeRegex, validatePattern, type RuleLike } from "../src/lib/scoring";

const rules: RuleLike[] = [
  { id: "r1", name: "Minta OTP", category: "OTP_REQUEST", type: "KEYWORD", pattern: "kode otp\nkirim otp", severity: "HIGH", weight: 24, explanation: "x" },
  { id: "r2", name: "Mendesak", category: "URGENCY", type: "KEYWORD", pattern: "segera\nbatas waktu", severity: "MEDIUM", weight: 14, explanation: "x" },
  { id: "r3", name: "Pemendek URL", category: "SUSPICIOUS_LINK", type: "REGEX", pattern: "https?://(bit\\.ly|tinyurl\\.com)/\\S+", severity: "MEDIUM", weight: 14, explanation: "x" },
  { id: "r4", name: "Regex rusak", category: "URGENCY", type: "REGEX", pattern: "([", severity: "LOW", weight: 6, explanation: "x" },
];

describe("scoring", () => {
  it("pesan netral = skor 0 / LOW", () => {
    const r = analyzeText("Halo, besok kita makan siang ya.", rules);
    assert.equal(r.score, 0);
    assert.equal(r.level, "LOW");
    assert.equal(r.indicators.length, 0);
  });

  it("mencocokkan keyword tanpa peduli huruf besar dan spasi ganda", () => {
    const r = analyzeText("SEGERA   kirim OTP ke nomor ini", rules);
    assert.deepEqual(r.indicators.map((i) => i.ruleId).sort(), ["r1", "r2"]);
  });

  it("menghitung bobot + bonus keragaman kategori (2 kategori = +5)", () => {
    assert.equal(computeScore([{ category: "OTP_REQUEST", weight: 24 }, { category: "URGENCY", weight: 14 }]), 43);
  });

  it("skor dibatasi 100", () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ category: "URGENCY" as const, weight: 30 + i }));
    assert.equal(computeScore(many), 100);
  });

  it("batas rentang level", () => {
    assert.equal(levelFromScore(29), "LOW");
    assert.equal(levelFromScore(30), "MEDIUM");
    assert.equal(levelFromScore(59), "MEDIUM");
    assert.equal(levelFromScore(60), "HIGH");
  });

  it("regex rusak tidak melempar error", () => {
    assert.doesNotThrow(() => analyzeText("apa saja", rules));
  });

  it("mendeteksi tautan pemendek via regex", () => {
    const r = analyzeText("klik https://bit.ly/abc123 sekarang", rules);
    assert.ok(r.indicators.some((i) => i.ruleId === "r3"));
  });

  it("isSafeRegex menolak kuantifier bersarang & regex tidak valid", () => {
    assert.equal(isSafeRegex("(a+)+$").ok, false);
    assert.equal(isSafeRegex("([").ok, false);
    assert.equal(isSafeRegex("transfer\\s+ke\\s+\\d+").ok, true);
  });

  it("validatePattern keyword", () => {
    assert.equal(validatePattern("KEYWORD", "  \n ").ok, false);
    assert.equal(validatePattern("KEYWORD", "ab").ok, false);
    assert.equal(validatePattern("KEYWORD", "kode otp").ok, true);
  });
});
