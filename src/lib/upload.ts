import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Uploads to the public "media" bucket and returns the public URL. Caller must be authorised first. */
export async function uploadImage(file: File, folder: string) {
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Image must be a JPG, PNG or WebP");
  if (file.size > 3 * 1024 * 1024) throw new Error("Image must be under 3 MB");
  const admin = createAdminClient();
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await admin.storage.from("media").upload(path, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return admin.storage.from("media").getPublicUrl(path).data.publicUrl;
}
