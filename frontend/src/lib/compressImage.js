// Phone photos of bills are usually 3-4 MB at 4000px+, but the scanner reads
// text fine at 1600px. Uploading the original over mobile data — and sending
// it on to the model as base64 — was most of the scan wait. Compress a copy
// for scanning only; the original file stays untouched as the attachment.

export const SCAN_MAX_EDGE = 1600;
export const SCAN_JPEG_QUALITY = 0.82;
// Below this the upload is already fast; recompressing only risks quality.
export const SCAN_SKIP_BYTES = 350 * 1024;

export const scaledSize = (width, height, maxEdge = SCAN_MAX_EDGE) => {
  const longest = Math.max(width, height);
  if (!longest || longest <= maxEdge) return { width, height };
  const ratio = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
};

/**
 * Returns a smaller JPEG copy of an image file for AI scanning, or the
 * original file when it is a PDF, already small, or anything goes wrong
 * (compression must never block a scan).
 */
export async function compressImageForScan(file) {
  if (!file || !file.type?.startsWith('image/') || file.size <= SCAN_SKIP_BYTES) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = scaledSize(bitmap.width, bitmap.height);
    if (width === bitmap.width && height === bitmap.height && file.type === 'image/jpeg') {
      bitmap.close?.();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', SCAN_JPEG_QUALITY)
    );
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', {
      type: 'image/jpeg',
    });
  } catch {
    return file;
  }
}
