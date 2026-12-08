/**
 * Membuat (atau mempromosikan) admin lewat CLI.
 *   npm run admin:create -- --email admin@contoh.com --name "Nama Admin"
 * Password dibaca dari env ADMIN_PASSWORD atau diminta lewat prompt tersembunyi.
 * Tambahkan --promote untuk menjadikan pengguna yang sudah ada sebagai ADMIN.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(question);
    const stdin = process.stdin;
    stdin.setRawMode?.(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (ch: string) => {
      for (const c of ch) {
        if (c === "\r" || c === "\n" || c === "\u0004") {
          stdin.setRawMode?.(false);
          stdin.pause();
          stdin.removeListener("data", onData);
          process.stdout.write("\n");
          return resolve(value);
        }
        if (c === "\u0003") process.exit(1);
        if (c === "\u007f") value = value.slice(0, -1);
        else value += c;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const email = (arg("email") ?? process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const name = (arg("name") ?? process.env.ADMIN_NAME ?? "Administrator").trim();
  const promote = process.argv.includes("--promote");
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Email tidak valid. Gunakan --email admin@contoh.com");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (!promote) throw new Error("Pengguna sudah ada. Tambahkan --promote untuk menjadikannya ADMIN.");
    await prisma.user.update({ where: { email }, data: { role: "ADMIN", status: "ACTIVE" } });
    console.log(`✓ ${email} sekarang ADMIN.`);
    return;
  }

  const password = process.env.ADMIN_PASSWORD ?? (await askHidden("Password admin (min. 10 karakter, huruf + angka): "));
  if (password.length < 10 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error("Password harus 10–72 karakter dan memuat huruf serta angka.");
  }
  await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 12), role: "ADMIN", progress: { create: {} } },
  });
  console.log(`✓ Admin dibuat: ${email}`);
}

main()
  .catch((e) => {
    console.error("✗", e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
