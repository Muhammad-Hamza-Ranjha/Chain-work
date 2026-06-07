export type CloudinaryFolder = "gigs" | "kyc" | "avatars";

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
}

interface CloudinaryRawResponse {
  secure_url?: string;
  public_id?: string;
  error?: { message?: string };
}

/**
 * Client-side unsigned upload to Cloudinary using the upload preset
 * configured in the dashboard. The preset must be set to "Unsigned" — we
 * scope into `folder` per upload so a single preset covers all three
 * surfaces (gigs/kyc/avatars).
 */
export async function uploadToCloudinary(
  file: File,
  folder: CloudinaryFolder
): Promise<CloudinaryUploadResult> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName) {
    throw new Error(
      "Cloudinary cloud name not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME."
    );
  }
  if (!preset) {
    throw new Error(
      "Cloudinary upload preset not configured. Set NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET."
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", preset);
  formData.append("folder", folder);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/upload`;
  const res = await fetch(endpoint, { method: "POST", body: formData });
  const data: CloudinaryRawResponse = await res.json().catch(() => ({}));

  if (!res.ok || !data.secure_url || !data.public_id) {
    const detail = data?.error?.message ?? `HTTP ${res.status}`;
    throw new Error(`Cloudinary upload failed: ${detail}`);
  }
  return { url: data.secure_url, publicId: data.public_id };
}
