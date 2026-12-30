import path from 'node:path';
import { put } from '@vercel/blob';
import sharp from 'sharp';
import { env } from '../config/env';
import { TOUR_IMAGES_DIR } from '../config/paths';
import { AppError } from '../utils/appError';

const usesBlob = Boolean(env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID);

async function toJpeg(input: Buffer): Promise<Buffer> {
  try {
    return await sharp(input)
      .rotate()
      .resize(2000, 1333)
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    throw new AppError('That image could not be read. Try another file.', 400);
  }
}

/**
 * Stores a tour photo and returns what a tour keeps in `imageCover` or
 * `images`: a full address in Vercel Blob, or a file name in public/img/tours.
 */
export async function saveTourPhoto(input: Buffer): Promise<string> {
  const jpeg = await toJpeg(input);
  const filename = `tour-${Date.now()}.jpeg`;

  if (usesBlob) {
    const blob = await put(`tours/${filename}`, jpeg, {
      access: 'public',
      addRandomSuffix: true,
      contentType: 'image/jpeg',
    });
    return blob.url;
  }

  // Vercel has no writable, permanent disk.
  if (process.env.VERCEL) {
    throw new AppError('Photo storage is not set up on this server.', 503);
  }
  await sharp(jpeg).toFile(path.join(TOUR_IMAGES_DIR, filename));
  return filename;
}
