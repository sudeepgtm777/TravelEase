import path from 'node:path';

// Resolves to backend/public from both src/config and dist/config.
export const PUBLIC_DIR = path.resolve(__dirname, '../../public');
export const TOUR_IMAGES_DIR = path.join(PUBLIC_DIR, 'img/tours');
export const USER_IMAGES_DIR = path.join(PUBLIC_DIR, 'img/users');
