import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/settings";
import { IMAGE_PRESETS, ImagePreset, processImageBuffer } from "@/lib/image-processor";

export const runtime = "nodejs";

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB raw input before compression

function isValidPreset(value: string): value is ImagePreset {
  return value in IMAGE_PRESETS;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required to upload media" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const folderOverride = formData.get("folder");
    const presetRaw = formData.get("preset");

    const preset: ImagePreset =
      typeof presetRaw === "string" && isValidPreset(presetRaw) ? presetRaw : "default";

    // Non-admin users can only upload avatars; admins can upload any preset
    if (!user.isAdmin && preset !== "avatar") {
      return NextResponse.json(
        { error: "Admin permission required for catalog and site media uploads" },
        { status: 403 }
      );
    }

    const settings = await getSiteSettings();
    const cloudName = (settings.cloudinary.cloudName || process.env.CLOUDINARY_CLOUD_NAME || "").trim();
    const apiKey = (settings.cloudinary.apiKey || process.env.CLOUDINARY_API_KEY || "").trim();
    const apiSecret = (settings.cloudinary.apiSecret || process.env.CLOUDINARY_API_SECRET || "").trim();
    const defaultFolder = (settings.cloudinary.folder || process.env.CLOUDINARY_UPLOAD_FOLDER || "voltgear").trim();

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        {
          error:
            "Cloudinary is not configured yet. Set Cloud Name, API Key, and API Secret in Admin -> Settings -> Cloudinary Media (or .env).",
        },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are allowed" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: "Image exceeds 15MB maximum raw upload size" }, { status: 400 });
    }

    // 1. Process, resize, and compress on the backend using sharp
    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const processed = await processImageBuffer(rawBuffer, file.type, preset);

    // 2. Prepare Cloudinary signed upload
    const folder =
      typeof folderOverride === "string" && folderOverride.trim()
        ? folderOverride.trim()
        : `${defaultFolder}/${preset}`;

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const baseName = file.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9-_]/g, "_") || "image";
    const optimizedBlob = new Blob([new Uint8Array(processed.buffer)], { type: processed.mimeType });

    const uploadPayload = new FormData();
    uploadPayload.append("file", optimizedBlob, `${baseName}.${processed.extension}`);
    uploadPayload.append("api_key", apiKey);
    uploadPayload.append("timestamp", timestamp);
    uploadPayload.append("folder", folder);
    uploadPayload.append("signature", signature);

    const cloudinaryRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: "POST",
        body: uploadPayload,
      }
    );

    const data = await cloudinaryRes.json();
    if (!cloudinaryRes.ok) {
      return NextResponse.json(
        { error: data?.error?.message || "Cloudinary upload failed" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      url: data.secure_url,
      publicId: data.public_id,
      width: processed.width || data.width,
      height: processed.height || data.height,
      format: processed.extension.toUpperCase(),
      originalBytes: processed.originalBytes,
      processedBytes: processed.processedBytes,
      savedPercent: processed.savedPercent,
    });
  } catch (err) {
    console.error("[POST /api/upload/cloudinary]", err);
    return NextResponse.json({ error: "Image processing or upload failed" }, { status: 500 });
  }
}
