/**
 * Upload validation shared by the quote API / enquiry pipeline.
 *
 * Vercel Functions have a request body limit below 4.5 MB, so uploads are
 * capped at 4 MB (leaving room for multipart form overhead). Files are checked
 * by both extension and file signature (magic bytes), not extension alone.
 */

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "4 MB";
export const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "ai", "cdr"] as const;

type UploadLike = {
  name: string;
  size: number;
  arrayBuffer: () => Promise<ArrayBuffer>;
};

export type UploadCheck =
  | { ok: true; ext: string }
  | { ok: false; error: string; status: number };

function startsWith(bytes: Uint8Array, sig: number[], offset = 0): boolean {
  if (bytes.length < offset + sig.length) return false;
  for (let i = 0; i < sig.length; i += 1) {
    if (bytes[offset + i] !== sig[i]) return false;
  }
  return true;
}

function ascii(bytes: Uint8Array, offset: number, length: number): string {
  if (bytes.length < offset + length) return "";
  let out = "";
  for (let i = 0; i < length; i += 1) out += String.fromCharCode(bytes[offset + i]);
  return out;
}

export function fileSignatureKind(bytes: Uint8Array): "pdf" | "jpeg" | "png" | "eps" | "cdr" | null {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf"; // %PDF-
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  // Illustrator files are commonly PDF-compatible, PostScript/EPS, or legacy EPS binary.
  if (ascii(bytes, 0, 4) === "%!PS") return "eps";
  if (startsWith(bytes, [0xc5, 0xd0, 0xd3, 0xc6])) return "eps";
  // CorelDRAW documents use the RIFF container with a CDR form type.
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "CDR") return "cdr";
  return null;
}

function signatureMatches(ext: string, kind: ReturnType<typeof fileSignatureKind>): boolean {
  switch (ext) {
    case "pdf":
      return kind === "pdf";
    case "jpg":
    case "jpeg":
      return kind === "jpeg";
    case "png":
      return kind === "png";
    case "ai":
      return kind === "pdf" || kind === "eps";
    case "cdr":
      return kind === "cdr";
    default:
      return false;
  }
}

/** Validate size, extension and magic bytes. Reads only the first 16 bytes. */
export async function validateUpload(file: UploadLike): Promise<UploadCheck> {
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: `File is too large. Please upload a file of ${MAX_UPLOAD_LABEL} or less.`, status: 413 };
  }
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (!(ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) {
    return { ok: false, error: "Unsupported file type. Please upload a PDF, JPG, PNG, AI or CDR file.", status: 400 };
  }
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return { ok: false, error: "We could not read the uploaded file. Please try again.", status: 400 };
  }
  const kind = fileSignatureKind(bytes.subarray(0, 16));
  if (!signatureMatches(ext, kind)) {
    return {
      ok: false,
      error: "The file does not appear to be a valid PDF, JPG, PNG, AI or CDR file. Please check the file and try again.",
      status: 400,
    };
  }
  return { ok: true, ext };
}
