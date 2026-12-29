import multer from 'multer';
import { HttpError } from '../utils/httpError.js';

// SVG is excluded on purpose: files are served from a public bucket.
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const createUpload = (allowedTypes, message) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 10 },
    fileFilter: (req, file, cb) =>
      allowedTypes.includes(file.mimetype) ? cb(null, true) : cb(new HttpError(400, message)),
  });

export const uploadListingPhoto = createUpload(IMAGE_TYPES, 'Only JPG, PNG, WEBP or GIF images are allowed');

export const uploadVerification = createUpload(
  [...IMAGE_TYPES, 'application/pdf'],
  'Only JPG, PNG, WEBP, GIF or PDF files are allowed'
);
