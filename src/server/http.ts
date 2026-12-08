import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ZodError, type ZodTypeAny, type z } from "zod";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const ok = <T>(data: T, status = 200) => NextResponse.json({ success: true, data }, { status });
export const created = <T>(data: T) => ok(data, 201);

export function errorResponse(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ success: false, error: { code, message, details } }, { status });
}

export type RouteCtx = { params: Promise<Record<string, string>> };
type Handler = (req: NextRequest, ctx: RouteCtx) => Promise<Response>;

/** Perlindungan CSRF tambahan untuk request yang mengubah data: Origin harus sama dengan Host. */
function assertSameOrigin(req: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  if (!origin) return; // klien non-browser; cookie SameSite=Lax tetap melindungi sesi browser
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {
    /* origin tidak valid */
  }
  if (!host || originHost !== host) throw new ApiError(403, "BAD_ORIGIN", "Permintaan ditolak karena asal (origin) tidak cocok.");
}

export function toErrorResponse(err: unknown) {
  if (err instanceof ApiError) return errorResponse(err.status, err.code, err.message, err.details);
  if (err instanceof ZodError) {
    const flat = err.flatten();
    return errorResponse(422, "VALIDATION_ERROR", "Data yang dikirim tidak valid.", {
      fieldErrors: flat.fieldErrors,
      formErrors: flat.formErrors,
    });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") return errorResponse(409, "CONFLICT", "Data dengan nilai tersebut sudah ada.");
    if (err.code === "P2025") return errorResponse(404, "NOT_FOUND", "Data tidak ditemukan.");
    if (err.code === "P2003") return errorResponse(409, "CONFLICT", "Data masih terhubung dengan data lain.");
  }
  console.error("[api] unhandled error:", err);
  return errorResponse(500, "INTERNAL_ERROR", "Terjadi kesalahan pada server. Silakan coba lagi.");
}

/** Pembungkus route handler: cek origin, tangkap error, dan bentuk response yang konsisten. */
export function route(handler: Handler): Handler {
  return async (req, ctx) => {
    try {
      assertSameOrigin(req);
      return await handler(req, ctx);
    } catch (err) {
      return toErrorResponse(err);
    }
  };
}

export function parseQuery<S extends ZodTypeAny>(req: NextRequest, schema: S): z.output<S> {
  const raw: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((v, k) => {
    if (v !== "") raw[k] = v;
  });
  return schema.parse(raw);
}

export async function parseJson<S extends ZodTypeAny>(req: NextRequest, schema: S): Promise<z.output<S>> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 1_000_000) throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Ukuran permintaan terlalu besar.");
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "Body permintaan bukan JSON yang valid.");
  }
  return schema.parse(body);
}

export function notFound(what = "Data"): never {
  throw new ApiError(404, "NOT_FOUND", `${what} tidak ditemukan.`);
}
