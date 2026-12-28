import path from 'node:path';
import type { RequestHandler } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { TOUR_IMAGES_DIR, USER_IMAGES_DIR } from '../config/paths';
import { AppError } from '../utils/appError';
import { currentUser } from './auth.middleware';

const imageUpload = (maxMegabytes: number) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMegabytes * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (file.mimetype.startsWith('image/')) cb(null, true);
      else cb(new AppError('Not an image!!!', 400));
    },
  });

async function saveJpeg(
  input: Buffer,
  size: { width: number; height: number },
  file: string,
) {
  let output: Buffer;
  try {
    output = await sharp(input)
      .rotate()
      .resize(size.width, size.height)
      .jpeg({ quality: 90 })
      .toBuffer();
  } catch {
    throw new AppError('That image could not be read. Try another file.', 400);
  }

  try {
    await sharp(output).toFile(file);
  } catch (error) {
    // Serverless hosts such as Vercel have no writable, permanent disk.
    if (process.env.VERCEL) {
      throw new AppError(
        'Photo uploads are not available on this server.',
        503,
      );
    }
    throw error;
  }
}

export const uploadUserPhoto = imageUpload(5).single('photo');

export const resizeUserPhoto: RequestHandler = async (req, _res, next) => {
  if (req.file) {
    const filename = `user-${currentUser(req).id}-${Date.now()}.jpeg`;
    await saveJpeg(
      req.file.buffer,
      { width: 500, height: 500 },
      path.join(USER_IMAGES_DIR, filename),
    );
    req.file.filename = filename;
  }
  next();
};

export const uploadTourImages = imageUpload(10).fields([
  { name: 'imageCover', maxCount: 1 },
  { name: 'images', maxCount: 3 },
]);

export const resizeTourImages: RequestHandler<{ id: string }> = async (
  req,
  _res,
  next,
) => {
  const files = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
  const prefix = `tour-${req.params.id.replace(/[^a-zA-Z0-9]/g, '')}-${Date.now()}`;

  const save = async (file: Express.Multer.File, suffix: string) => {
    const filename = `${prefix}-${suffix}.jpeg`;
    await saveJpeg(
      file.buffer,
      { width: 2000, height: 1333 },
      path.join(TOUR_IMAGES_DIR, filename),
    );
    return filename;
  };

  req.body ??= {};
  if (files.imageCover) {
    req.body.imageCover = await save(files.imageCover[0], 'cover');
  }
  if (files.images) {
    req.body.images = await Promise.all(
      files.images.map((file, index) => save(file, `${index + 1}`)),
    );
  }
  next();
};
