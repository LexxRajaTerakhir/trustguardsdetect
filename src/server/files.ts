import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { MAX_EVIDENCE_BYTES } from "@/lib/constants";
import { ApiError } from "./http";

export function uploadRoot(): string {
  return path.resolve(process.env.UPLOAD_DIR || "./uploads");
}

type Detected = { mime: "image/png" | "image/jpeg" | "application/pdf"; ext: "png" | "jpg" | "pdf" };

/** Deteksi tipe berdasarkan magic bytes — tidak percaya pada nama file atau header MIME dari klien. */
export function detectFileType(buf: Buffer): Detected | null {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buf.length >= 5 && buf.subarray(0, 5).toString("latin1") === "%PDF-") return { mime: "application/pdf", ext: "pdf" };
  return null;
}

export function sanitizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "bukti";
  return base.replace(/[^\w.\- ]+/g, "_").slice(0, 100) || "bukti";
}

export async function saveEvidence(file: File) {
  if (file.size === 0) throw new ApiError(422, "INVALID_FILE", "File bukti kosong.");
  if (file.size > MAX_EVIDENCE_BYTES) {
    throw new ApiError(422, "FILE_TOO_LARGE", `Ukuran file maksimal ${MAX_EVIDENCE_BYTES / 1024 / 1024} MB.`);
  }
  const buf = Buffer.from(await file.arrayBuffer());
  const type = detectFileType(buf);
  if (!type) throw new ApiError(422, "INVALID_FILE_TYPE", "Tipe file tidak didukung. Gunakan PNG, JPG, atau PDF.");

  const rel = `reports/${randomUUID()}.${type.ext}`;
  const abs = path.join(uploadRoot(), rel);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, buf, { flag: "wx" });
  return { path: rel, name: sanitizeFileName(file.name), mime: type.mime, size: buf.length };
}

function resolveSafe(rel: string): string {
  const root = uploadRoot();
  const abs = path.resolve(root, rel);
  if (!abs.startsWith(root + path.sep)) throw new ApiError(400, "INVALID_PATH", "Lokasi file tidak valid.");
  return abs;
}

export async function readEvidence(rel: string): Promise<Buffer> {
  try {
    return await readFile(resolveSafe(rel));
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(404, "NOT_FOUND", "File bukti tidak ditemukan.");
  }
}

export async function removeEvidence(rel: string | null | undefined) {
  if (!rel) return;
  try {
    await unlink(resolveSafe(rel));
  } catch {
    /* abaikan bila sudah hilang */
  }
}
