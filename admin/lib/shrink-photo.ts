/** The size the API stores. */
const WIDTH = 2000;
const HEIGHT = 1333;

/**
 * Crops a photo to the size the website uses before it is sent, because Vercel
 * refuses requests above 4.5 MB and phone photos are often larger.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error(
      'This photo could not be opened. Please use a JPG, PNG or WebP file.',
    );
  });

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d')!;
  // JPEG has no transparency; without this, see-through parts turn black.
  context.fillStyle = 'white';
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const scale = Math.max(WIDTH / image.width, HEIGHT / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  context.drawImage(
    image,
    (WIDTH - width) / 2,
    (HEIGHT - height) / 2,
    width,
    height,
  );
  image.close();

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Could not read this photo.')),
      'image/jpeg',
      0.9,
    ),
  );
}
