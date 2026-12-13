/** Detects the real image type from its first bytes. The browser-supplied MIME type is NOT trusted. */
export type ImageKind = { mime: "image/webp" | "image/jpeg" | "image/png"; ext: "webp" | "jpg" | "png" };

export function sniffImage(bytes: Uint8Array): ImageKind | null {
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
  )
    return { mime: "image/webp", ext: "webp" };
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    return { mime: "image/jpeg", ext: "jpg" };
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
    return { mime: "image/png", ext: "png" };
  return null;
}

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
