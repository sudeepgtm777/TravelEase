'use client';

import { ImagePlusIcon, Loader2Icon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api, errorMessage } from '@/lib/axios';
import { tourPhotoUrl } from '@/lib/photos';
import { shrinkPhoto } from '@/lib/shrink-photo';

interface PhotoPickerProps {
  label: string;
  photo: string;
  onChange: (photo: string) => void;
  /** Lets the form wait until every photo has been sent. */
  onUploading: (change: 1 | -1) => void;
}

/** Sends a photo as soon as it is chosen, so each request stays small. */
export default function PhotoPicker({
  label,
  photo,
  onChange,
  onUploading,
}: PhotoPickerProps) {
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    onUploading(1);
    try {
      const small = await shrinkPhoto(file).catch((error: Error) => {
        toast.error(error.message);
      });
      if (!small) return;
      const form = new FormData();
      form.append('photo', small, 'photo.jpg');
      const { data } = await api.post('/admin/photos', form);
      onChange(data.data.data.photo);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
      onUploading(-1);
    }
  };

  return (
    <div className="grid content-start gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <label className="border-input bg-muted/40 hover:bg-muted focus-within:ring-ring/50 relative flex aspect-3/2 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed focus-within:ring-[3px]">
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={`Choose ${label.toLowerCase()}`}
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            // Allows choosing the same file again after an error.
            event.target.value = '';
          }}
        />
        {photo && (
          <img
            src={tourPhotoUrl(photo)}
            alt={label}
            className="absolute inset-0 size-full object-cover"
          />
        )}
        {busy ? (
          <Loader2Icon className="bg-background relative size-8 animate-spin rounded-full p-1.5" />
        ) : (
          !photo && (
            <span className="text-muted-foreground flex items-center gap-2 text-sm">
              <ImagePlusIcon className="size-4" />
              Choose photo
            </span>
          )
        )}
      </label>
      {photo && (
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-xs">
            Click the photo to replace it
          </span>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => onChange('')}
            disabled={busy}
          >
            Remove
          </Button>
        </div>
      )}
    </div>
  );
}
