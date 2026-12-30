import { randomUUID } from 'node:crypto';
import { getSupabase } from '../config/supabase.js';
import { HttpError } from '../utils/httpError.js';

const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
};

const upload = async (bucket, folder, file) => {
  const path = `${folder}/${randomUUID()}.${EXTENSIONS[file.mimetype]}`;
  const storage = getSupabase().storage.from(bucket);

  const { error } = await storage.upload(path, file.buffer, { contentType: file.mimetype });
  if (error) {
    console.error('Storage upload failed:', error);
    throw new HttpError(502, `File upload failed: ${error.message}`);
  }
  return path;
};

/** For public buckets: uploads under an unguessable name and returns the public URL. */
export const uploadFile = async (bucket, folder, file) => {
  const path = await upload(bucket, folder, file);
  return getSupabase().storage.from(bucket).getPublicUrl(path).data.publicUrl;
};

/** For private buckets: returns only the object path, to be signed when it is read. */
export const uploadPrivateFile = upload;

const SIGNED_URL_SECONDS = 60 * 60;

/** Rows saved before the bucket became private hold a full public URL. */
export const toStoragePath = (bucket, stored) => {
  const marker = `/object/public/${bucket}/`;
  const at = stored.indexOf(marker);
  return at === -1 ? stored : decodeURIComponent(stored.slice(at + marker.length));
};

/** A temporary link to a private file, or null if one cannot be made. */
export const signFileUrl = async (bucket, stored) => {
  try {
    const { data, error } = await getSupabase()
      .storage.from(bucket)
      .createSignedUrl(toStoragePath(bucket, stored), SIGNED_URL_SECONDS);
    if (error) throw error;
    return data.signedUrl;
  } catch (error) {
    console.warn('Could not sign a file link:', error.message);
    return null;
  }
};
