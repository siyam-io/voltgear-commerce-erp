import sharp from "sharp";

export type ImagePreset = "product" | "category" | "banner" | "avatar" | "logo" | "default";

interface PresetSpec {
  width: number;
  height: number;
  fit: "cover" | "inside";
  quality: number;
}

export const IMAGE_PRESETS: Record<ImagePreset, PresetSpec> = {
  product: { width: 1000, height: 750, fit: "cover", quality: 82 },
  category: { width: 800, height: 600, fit: "cover", quality: 80 },
  banner: { width: 1280, height: 720, fit: "cover", quality: 82 },
  avatar: { width: 400, height: 400, fit: "cover", quality: 80 },
  logo: { width: 512, height: 200, fit: "inside", quality: 88 },
  default: { width: 1200, height: 1200, fit: "inside", quality: 82 },
};

export interface ProcessedImageResult {
  buffer: Buffer;
  mimeType: string;
  extension: string;
  width: number;
  height: number;
  originalBytes: number;
  processedBytes: number;
  savedPercent: number;
}

export async function processImageBuffer(
  inputBuffer: Buffer,
  mimeType: string,
  preset: ImagePreset = "default"
): Promise<ProcessedImageResult> {
  const originalBytes = inputBuffer.byteLength;

  // Keep vector SVGs crisp without rasterizing
  if (mimeType === "image/svg+xml") {
    return {
      buffer: inputBuffer,
      mimeType: "image/svg+xml",
      extension: "svg",
      width: 0,
      height: 0,
      originalBytes,
      processedBytes: originalBytes,
      savedPercent: 0,
    };
  }

  const spec = IMAGE_PRESETS[preset] ?? IMAGE_PRESETS.default;

  const { data, info } = await sharp(inputBuffer)
    .rotate() // Auto-orient from EXIF before stripping metadata
    .resize({
      width: spec.width,
      height: spec.height,
      fit: spec.fit,
      position: "centre",
      withoutEnlargement: spec.fit === "inside",
    })
    .webp({
      quality: spec.quality,
      effort: 4,
    })
    .toBuffer({ resolveWithObject: true });

  const processedBytes = data.byteLength;
  const savedPercent =
    originalBytes > 0
      ? Math.max(0, Math.round(((originalBytes - processedBytes) / originalBytes) * 100))
      : 0;

  return {
    buffer: data,
    mimeType: "image/webp",
    extension: "webp",
    width: info.width,
    height: info.height,
    originalBytes,
    processedBytes,
    savedPercent,
  };
}
