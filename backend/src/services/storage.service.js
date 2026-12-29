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

/** Uploads a multer file under an unguessable name and returns its public URL. */
export const uploadFile = async (bucket, folder, file) => {
  const path = `${folder}/${randomUUID()}.${EXTENSIONS[file.mimetype]}`;
  const storage = getSupabase().storage.from(bucket);

  const { error } = await storage.upload(path, file.buffer, { contentType: file.mimetype });
  if (error) {
    console.error('Storage upload failed:', error);
    throw new HttpError(502, `File upload failed: ${error.message}`);
  }
  return storage.getPublicUrl(path).data.publicUrl;
};
