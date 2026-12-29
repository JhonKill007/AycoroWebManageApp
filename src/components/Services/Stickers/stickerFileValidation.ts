import { MAX_SIDE, MAX_UPLOAD_BYTES, MIN_SIDE } from "../../Models/Stickers/StickerManageModel";

export type LocalFileCheck =
  | { ok: true }
  | { ok: false; error: string };

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];

export const sniffStaticImage = (bytes: Uint8Array): "png" | "webp" | null => {
  if (
    bytes.length >= 8 &&
    bytes[0] === PNG_MAGIC[0] &&
    bytes[1] === PNG_MAGIC[1] &&
    bytes[2] === PNG_MAGIC[2] &&
    bytes[3] === PNG_MAGIC[3]
  ) {
    return "png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }
  return null;
};

export const validateLocalStickerFile = (
  file: { name: string; type: string; size: number },
  bytes: Uint8Array,
  width?: number,
  height?: number,
): LocalFileCheck => {
  if (file.size > MAX_UPLOAD_BYTES || bytes.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "El archivo supera 1 MiB." };
  }
  const kind = sniffStaticImage(bytes);
  if (!kind) {
    return { ok: false, error: "Solo se aceptan PNG o WebP estáticos." };
  }
  if (width != null && height != null) {
    if (width < MIN_SIDE || height < MIN_SIDE) {
      return { ok: false, error: "El lado mínimo es 256 px." };
    }
    if (width > MAX_SIDE || height > MAX_SIDE) {
      return { ok: false, error: "El lado máximo es 2048 px." };
    }
  }
  return { ok: true };
};

/** PUT to the signed URL must not carry Manage or Aycoro JWTs. */
export const buildR2PutHeaders = (contentType: string): Record<string, string> => ({
  "Content-Type": contentType || "application/octet-stream",
});
