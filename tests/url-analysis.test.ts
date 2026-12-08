import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { analyzeUrl, isPrivateOrLocalHost, getRegistrableDomain, levenshtein } from "../src/lib/url-analysis";

const ids = (u: string) => analyzeUrl(u).indicators.map((i) => i.id);

describe("url-analysis", () => {
  it("menolak input kosong, spasi, dan skema berbahaya", () => {
    assert.equal(analyzeUrl("").valid, false);
    assert.equal(analyzeUrl("a b.com").valid, false);
    assert.equal(analyzeUrl("javascript:alert(1)").valid, false);
    assert.equal(analyzeUrl("ftp://contoh.com").valid, false);
    assert.equal(analyzeUrl("localhost").valid, false);
  });

  it("situs resmi berHTTPS tidak punya indikator", () => {
    const r = analyzeUrl("https://www.bca.co.id/id/personal");
    assert.equal(r.valid, true);
    assert.equal(r.riskScore, 0);
    assert.equal(r.isHttps, true);
  });

  it("HTTP biasa ditandai", () => {
    assert.ok(ids("http://contoh.com").includes("no-https"));
  });

  it("mendeteksi IP, userinfo, dan port aneh", () => {
    assert.ok(ids("http://192.168.1.10:8080/login").includes("ip-host"));
    assert.ok(ids("https://bca.co.id@evil.com/").includes("userinfo"));
    assert.ok(ids("https://contoh.com:8443/").includes("odd-port"));
  });

  it("mendeteksi peniruan brand", () => {
    assert.ok(ids("https://bca-login-secure.xyz").some((i) => i.startsWith("brand")));
    assert.ok(ids("https://klikbca.verifikasi-akun.top/x").some((i) => i.startsWith("brand")));
    assert.ok(ids("https://tokopedla.com").includes("brand-typosquat"));
    assert.ok(ids("https://shopee.login-promo.com").includes("brand-in-subdomain"));
  });

  it("tidak menandai domain brand resmi", () => {
    assert.equal(analyzeUrl("https://tokopedia.com/p/1").indicators.filter((i) => i.id.startsWith("brand")).length, 0);
    assert.equal(analyzeUrl("https://accounts.google.com/").indicators.filter((i) => i.id.startsWith("brand")).length, 0);
  });

  it("tidak salah menandai kata biasa (data.com)", () => {
    assert.equal(analyzeUrl("https://data.com").indicators.filter((i) => i.id.startsWith("brand")).length, 0);
  });

  it("mendeteksi pemendek, file apk, punycode", () => {
    assert.ok(ids("https://bit.ly/abc").includes("shortener"));
    assert.ok(ids("https://contoh.com/hadiah.apk").includes("download"));
    assert.ok(ids("https://xn--bca-9ua.com").includes("punycode"));
  });

  it("skor tinggi untuk kombinasi indikator", () => {
    const r = analyzeUrl("http://bca-login-verifikasi.top/update.apk");
    assert.equal(r.riskLevel, "HIGH");
  });

  it("host privat dikenali", () => {
    assert.equal(isPrivateOrLocalHost("127.0.0.1"), true);
    assert.equal(isPrivateOrLocalHost("10.0.0.5"), true);
    assert.equal(isPrivateOrLocalHost("172.20.1.1"), true);
    assert.equal(isPrivateOrLocalHost("169.254.169.254"), true);
    assert.equal(isPrivateOrLocalHost("localhost"), true);
    assert.equal(isPrivateOrLocalHost("contoh.com"), false);
    assert.equal(isPrivateOrLocalHost("8.8.8.8"), false);
  });

  it("util domain", () => {
    assert.equal(getRegistrableDomain("www.bca.co.id"), "bca.co.id");
    assert.equal(getRegistrableDomain("a.b.contoh.com"), "contoh.com");
    assert.equal(levenshtein("kitten", "sitting"), 3);
  });
});
