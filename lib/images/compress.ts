/**
 * Shrink a photo in the browser BEFORE it is uploaded.
 *
 * Vercel rejects any function request whose body exceeds ~4.5MB, and it does
 * so at the edge — the route never runs, so no error of ours can explain it.
 * Measured on production: a 4.0MB body is accepted, a 4.4MB body comes back
 * 413 FUNCTION_PAYLOAD_TOO_LARGE.
 *
 * Wedding studio JPEGs are routinely 3–5MB, which is exactly astride that
 * line. One couple selected a batch and watched 5 of them land with no
 * explanation for the rest: the ones that happened to fall under the ceiling.
 *
 * Storage's render transform already shrinks photos on the way OUT (see
 * resize.ts). This is the other half — the way IN.
 */

/**
 * Long edge, in pixels, that an uploaded photo is fitted inside.
 *
 * 3072 rather than 2048 because PHOTO_WIDTHS.full asks Storage for 2048 of
 * WIDTH, and wedding photos are overwhelmingly portrait. At a 2048 long edge
 * a 3547x5321 original becomes 1365x2048 — only 1365 wide, so the
 * full-screen view lost a third of the resolution it used to get. 3072 makes
 * that same photo 2048x3072, which is exactly what the lightbox wants, and
 * it still only weighs ~0.45MB (measured) against a ~4.5MB ceiling.
 */
export const UPLOAD_MAX_EDGE = 3072;

/** JPEG quality for the re-encode. 0.82 is visually clean at 2048px. */
export const UPLOAD_QUALITY = 0.82;

/**
 * Re-encode anything at or above this, even when its pixel size is already
 * fine — a 4MB 1500px photo still has to come down. Comfortably under the
 * ~4.5MB ceiling so the multipart envelope can't push us over it.
 */
const ALWAYS_COMPRESS_BYTES = 1024 * 1024;

/** Fit w*h inside a square of maxEdge, keeping the aspect ratio. */
export function fitWithin(
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number; scaled: boolean } {
  const longEdge = Math.max(width, height);
  if (longEdge <= maxEdge) return { width, height, scaled: false };
  const ratio = maxEdge / longEdge;
  return {
    // A 20000x50 panorama rounds its short edge to 0, which makes a canvas
    // that throws. One pixel is the floor.
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
    scaled: true,
  };
}

/** Leave the file alone? Animated GIFs and already-small photos qualify. */
export function shouldSkipCompression(
  file: { size: number; type: string },
  needsResize: boolean,
): boolean {
  // Re-encoding a GIF through a canvas keeps the first frame and drops the
  // animation, which is a worse outcome than a large upload.
  if (file.type === "image/gif") return true;
  if (needsResize) return false;
  return file.size < ALWAYS_COMPRESS_BYTES;
}

function renamedToJpg(name: string): string {
  return name.replace(/\.[^.]+$/, "") + ".jpg";
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  // createImageBitmap handles EXIF orientation in current browsers, so a
  // portrait phone photo doesn't come out sideways.
  return await createImageBitmap(file, { imageOrientation: "from-image" });
}

/**
 * Downscale and re-encode `file` as JPEG. Returns the ORIGINAL file if
 * anything goes wrong or if compression isn't worth it — this must never be
 * the reason an upload fails, so every failure path degrades to "send what
 * the user picked" and lets the server answer.
 */
export async function compressForUpload(
  file: File,
  maxEdge: number = UPLOAD_MAX_EDGE,
  quality: number = UPLOAD_QUALITY,
): Promise<File> {
  if (typeof createImageBitmap !== "function") return file;
  if (file.type === "image/gif") return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await loadBitmap(file);
  } catch {
    return file;
  }

  try {
    const fit = fitWithin(bitmap.width, bitmap.height, maxEdge);
    if (shouldSkipCompression(file, fit.scaled)) return file;

    const canvas = document.createElement("canvas");
    canvas.width = fit.width;
    canvas.height = fit.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, fit.width, fit.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (!blob) return file;
    // A photo that was already well-compressed can come out bigger after a
    // resize+re-encode. Keeping the smaller of the two is always correct.
    if (blob.size >= file.size && !fit.scaled) return file;

    return new File([blob], renamedToJpg(file.name), {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    bitmap.close();
  }
}
