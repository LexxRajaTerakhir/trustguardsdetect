import type { NextAuthConfig } from "next-auth";

/**
 * Konfigurasi Auth.js yang aman untuk Edge runtime (dipakai middleware).
 * Provider & akses database berada di `auth.ts` supaya tidak ikut ke bundle Edge.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? "USER";
      }
      return token;
    },
    session({ session, token }) {
      if (typeof token.id === "string") session.user.id = token.id;
      if (token.role === "ADMIN" || token.role === "USER") session.user.role = token.role;
      return session;
    },
    authorized({ auth, request: { nextUrl } }) {
      const path = nextUrl.pathname;
      const user = auth?.user;
      const isAuthPage = path === "/login" || path === "/register";
      if (isAuthPage && user && !nextUrl.searchParams.has("expired")) return Response.redirect(new URL("/dashboard", nextUrl));
      if (path === "/" || isAuthPage) return true;
      if (!user) return false; // diarahkan ke /login?callbackUrl=...
      if (path.startsWith("/admin") && user.role !== "ADMIN") {
        return Response.redirect(new URL("/dashboard", nextUrl));
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
