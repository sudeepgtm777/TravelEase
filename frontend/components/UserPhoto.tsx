'use client';

import { useCallback, useState } from 'react';
import { DEFAULT_USER_PHOTO, userPhotoUrl } from '@/lib/photos';

interface UserPhotoProps {
  photo: string | undefined;
  alt: string;
  className?: string;
}

/** Falls back to the default picture when Google's cannot be loaded. */
export default function UserPhoto({ photo, alt, className }: UserPhotoProps) {
  const src = userPhotoUrl(photo);
  const [failed, setFailed] = useState<string>();

  // The picture may have failed before React was ready to hear about it.
  const checkEarlyFailure = useCallback(
    (image: HTMLImageElement | null) => {
      if (image?.complete && image.naturalWidth === 0) setFailed(src);
    },
    [src],
  );

  return (
    <img
      ref={checkEarlyFailure}
      className={className}
      src={failed === src ? DEFAULT_USER_PHOTO : src}
      alt={alt}
      // Google sometimes refuses to show pictures to requests naming a website.
      referrerPolicy="no-referrer"
      onError={() => setFailed(src)}
    />
  );
}
