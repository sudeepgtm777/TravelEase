import { tourPhotoUrl } from '@/lib/photos';

interface TourPicturesProps {
  images: string[];
  tourName: string;
}

export default function TourPictures({ images, tourName }: TourPicturesProps) {
  return (
    <section className="section-pictures">
      {images.map((image, index) => (
        <div className="picture-box" key={image}>
          <img
            className={`picture-box__img picture-box__img--${index + 1}`}
            src={tourPhotoUrl(image)}
            alt={`${tourName}, photo ${index + 1}`}
          />
        </div>
      ))}
    </section>
  );
}
