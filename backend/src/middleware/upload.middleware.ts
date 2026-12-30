import multer from 'multer';
import { AppError } from '../utils/appError';

/** Reads one image from the form field "photo" into memory. */
export const uploadPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new AppError('Not an image!!!', 400));
  },
}).single('photo');
