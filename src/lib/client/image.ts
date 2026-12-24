/** The longest side a stored picture needs: sharp across a full-width page on a high-density screen. */
const MAX_SIDE = 2560;
/** Files already this small and within MAX_SIDE are sent as they are, unless they are photos. */
const SMALL_BYTES = 1024 * 1024;

export type PreparedImage = { file: File; width: number; height: number };

/** The size a picture is stored at: never larger than it came, never longer than MAX_SIDE. */
export function fitSize(width: number, height: number, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

const encode = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.86));

/**
 * Readies a picture for upload: large ones are scaled down, so a phone photo over the upload limit still works
 * and pages stay quick. Photos are always drawn afresh, which leaves behind the place and device details
 * cameras write into them. Anything the browser can't read is sent as it is, and the server decides.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return { file, width: 0, height: 0 };
  }
  try {
    const size = fitSize(bitmap.width, bitmap.height);
    const fits = size.width === bitmap.width && size.height === bitmap.height;
    if (fits && file.size <= SMALL_BYTES && file.type === "image/png") return { file, ...size };
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, size.width, size.height);
    let blob = await encode(canvas, "image/webp");
    // A browser that can't write WebP hands back a PNG, which is far too heavy for a photo.
    if (blob?.type !== "image/webp" && file.type === "image/jpeg") blob = await encode(canvas, "image/jpeg");
    if (!blob) return { file, ...size };
    return { file: new File([blob], file.name, { type: blob.type }), ...size };
  } catch {
    return { file, width: bitmap.width, height: bitmap.height };
  } finally {
    bitmap.close();
  }
}
