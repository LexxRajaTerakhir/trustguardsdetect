import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { prisma } from "./prisma";
import { loginSchema } from "./validation/auth";
import { verifyPassword } from "@/server/password";
import { checkRateLimit, clientIp } from "@/server/rate-limit";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw, request) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        // Batasi percobaan login per email+IP (anti brute-force).
        const ip = request ? clientIp(request) : "unknown";
        if (!checkRateLimit(`login:${ip}:${email}`, 8, 15 * 60_000).allowed) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        const valid = await verifyPassword(password, user?.passwordHash);
        if (!user || !valid || user.status !== "ACTIVE") return null;

        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
});
