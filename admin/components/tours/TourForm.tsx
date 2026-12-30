'use client';

import { PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import Field from '@/components/shared/Field';
import Person from '@/components/shared/Person';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { useRows } from '@/hooks/use-rows';
import { api, errorMessage } from '@/lib/axios';
import { parseCoordinates, showCoordinates } from '@/lib/coordinates';
import {
  DIFFICULTIES,
  type Guide,
  type ItineraryDay,
  type Tour,
} from '@/lib/types';
import FormSection from './FormSection';
import PhotoPicker from './PhotoPicker';
import RowButtons from './RowButtons';

/** The tour page has room for three photos below the cover. */
const PHOTO_COUNT = 3;

const DAY_FIELDS: {
  name: keyof ItineraryDay;
  label: string;
  example?: string;
}[] = [
  { name: 'destination', label: 'Destination', example: 'Pokhara to Tatopani' },
  { name: 'car', label: 'Hours by car', example: '5-6' },
  { name: 'overnight', label: 'Overnight in' },
  { name: 'food', label: 'Food' },
  { name: 'accommodation', label: 'Accommodation' },
  { name: 'overnightStay', label: 'Overnight stay' },
  { name: 'journey', label: 'Journey' },
  { name: 'leisureTime', label: 'Leisure time' },
];

const coordinatesError = (text: string) =>
  text && !parseCoordinates(text)
    ? 'Use latitude, longitude, such as 28.2096, 83.9856'
    : undefined;

interface TourFormProps {
  /** Left out when adding a new tour. */
  tour?: Tour;
  guides: Guide[];
}

export default function TourForm({ tour, guides }: TourFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [uploads, setUploads] = useState(0);

  const [start, setStart] = useState(
    showCoordinates(tour?.startLocation?.coordinates),
  );
  const dates = useRows(
    (tour?.startDates ?? []).map((date) => ({ date: date.slice(0, 10) })),
  );
  const stops = useRows(
    (tour?.locations ?? []).map((place) => ({
      day: String(place.day ?? ''),
      description: place.description ?? '',
      address: place.address,
      coordinates: showCoordinates(place.coordinates),
    })),
  );
  const days = useRows<ItineraryDay>(tour?.itinerary ?? []);
  const [cover, setCover] = useState(tour?.imageCover ?? '');
  const [photos, setPhotos] = useState(() =>
    Array.from(
      { length: Math.max(PHOTO_COUNT, tour?.images.length ?? 0) },
      (_, index) => tour?.images[index] ?? '',
    ),
  );

  const onUploading = (change: 1 | -1) => setUploads((old) => old + change);

  /** Keeps the time of day of dates that were already there. */
  const fullDate = (date: string) =>
    tour?.startDates.find((old) => old.startsWith(date)) ??
    `${date}T09:00:00.000Z`;

  /** Collects what is sent to the API, or explains what is still wrong. */
  const readForm = (form: FormData) => {
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const startPlace = parseCoordinates(start);
    if (!startPlace) throw new Error('Check the coordinates of the start.');
    if (!cover) throw new Error('Please choose a cover photo.');

    const chosen = form.getAll('guides').map(String);
    const before = tour?.guides.map(({ _id }) => _id) ?? [];
    const guidesChanged =
      chosen.length !== before.length ||
      chosen.some((id) => !before.includes(id));

    return {
      name: text('name'),
      summary: text('summary'),
      description: text('description'),
      price: Number(text('price')),
      duration: Number(text('duration')),
      maxGroupSize: Number(text('maxGroupSize')),
      difficulty: text('difficulty'),
      secretTour: form.has('secretTour'),
      startDates: [...new Set(dates.values.map(({ date }) => date))]
        .sort()
        .map(fullDate),
      startLocation: {
        coordinates: startPlace,
        description: text('startName'),
        address: text('startAddress'),
      },
      locations: stops.values.map(({ coordinates, day, ...place }, index) => {
        const position = parseCoordinates(coordinates);
        if (!position) {
          throw new Error(`Check the coordinates of stop ${index + 1}.`);
        }
        return { ...place, coordinates: position, day: Number(day) };
      }),
      itinerary: days.values.map((day, index) => ({ ...day, day: index + 1 })),
      imageCover: cover,
      images: photos.filter(Boolean),
      // Deactivated guides are not listed here. Leaving the guides out when
      // nothing changed keeps them on the tour.
      ...(guidesChanged ? { guides: chosen } : {}),
    };
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let values: ReturnType<typeof readForm>;
    try {
      values = readForm(new FormData(event.currentTarget));
    } catch (error) {
      toast.error((error as Error).message);
      return;
    }

    setSaving(true);
    try {
      if (tour) await api.patch(`/admin/tours/${tour._id}`, values);
      else await api.post('/admin/tours', values);
      toast.success(tour ? 'The tour was saved.' : 'The tour was added.');
      router.push('/tours');
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
      setSaving(false);
    }
  };

  const submitLabel = () => {
    if (uploads > 0) return 'Sending photo…';
    if (saving) return 'Saving…';
    return tour ? 'Save changes' : 'Add tour';
  };

  return (
    <form
      onSubmit={submit}
      className="mx-auto grid w-full max-w-4xl grid-cols-[minmax(0,1fr)] gap-4"
    >
      <FormSection title="Basics">
        <Field label="Name" hint="8 to 40 characters">
          <Input
            name="name"
            defaultValue={tour?.name}
            required
            minLength={8}
            maxLength={40}
          />
        </Field>
        <Field
          label="Summary"
          hint="One or two sentences, shown on the tour card"
        >
          <Textarea
            name="summary"
            defaultValue={tour?.summary}
            required
            rows={2}
          />
        </Field>
        <Field
          label="Description"
          hint="Shown on the tour page. Start a new line for a new paragraph."
        >
          <Textarea
            name="description"
            defaultValue={tour?.description}
            rows={6}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Price per person (Rs)">
            <Input
              name="price"
              type="number"
              min={1}
              step="any"
              defaultValue={tour?.price}
              required
            />
          </Field>
          <Field label="Length in days">
            <Input
              name="duration"
              type="number"
              min={1}
              defaultValue={tour?.duration}
              required
            />
          </Field>
          <Field label="Largest group">
            <Input
              name="maxGroupSize"
              type="number"
              min={1}
              defaultValue={tour?.maxGroupSize}
              required
            />
          </Field>
          <Field label="Difficulty">
            <NativeSelect
              name="difficulty"
              defaultValue={tour?.difficulty ?? 'easy'}
            >
              {DIFFICULTIES.map((difficulty) => (
                <option key={difficulty}>{difficulty}</option>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="secretTour"
            defaultChecked={tour?.secretTour}
            className="accent-primary size-4"
          />
          Hide this tour from the website
        </label>
      </FormSection>

      <FormSection title="Photos" description="Photos are cropped to 3:2.">
        <div className="grid gap-4 sm:grid-cols-2">
          <PhotoPicker
            label="Cover photo"
            photo={cover}
            onChange={setCover}
            onUploading={onUploading}
          />
          {photos.map((photo, index) => (
            <PhotoPicker
              key={index}
              label={`Photo ${index + 1}`}
              photo={photo}
              onChange={(next) =>
                setPhotos((old) =>
                  old.map((current, at) => (at === index ? next : current)),
                )
              }
              onUploading={onUploading}
            />
          ))}
        </div>
      </FormSection>

      <FormSection
        title="Start dates"
        description="The website shows the earliest one."
      >
        <div className="flex flex-wrap gap-2">
          {dates.rows.map(({ key, value }, index) => (
            <div key={key} className="flex">
              <Input
                type="date"
                aria-label={`Start date ${index + 1}`}
                className="w-40"
                value={value.date}
                onChange={(event) =>
                  dates.change(key, { date: event.target.value })
                }
                required
              />
              <RowButtons
                name={`start date ${index + 1}`}
                onRemove={() => dates.remove(key)}
              />
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() => dates.add({ date: '' })}
          >
            <PlusIcon />
            Add date
          </Button>
        </div>
      </FormSection>

      <FormSection
        title="Start and stops"
        description="In Google Maps, right-click a place and click the numbers to copy its coordinates."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Starts in" hint="Shown on the tour card">
            <Input
              name="startName"
              defaultValue={tour?.startLocation?.description}
              placeholder="Pokhara, Nepal"
              required
            />
          </Field>
          <Field label="Address">
            <Input
              name="startAddress"
              defaultValue={tour?.startLocation?.address}
            />
          </Field>
          <Field label="Start coordinates" error={coordinatesError(start)}>
            <Input
              value={start}
              onChange={(event) => setStart(event.target.value)}
              placeholder="28.2096, 83.9856"
              required
            />
          </Field>
        </div>
        {stops.rows.map(({ key, value }, index) => (
          <div
            key={key}
            className="flex items-start gap-2 border-t pt-4 max-sm:flex-wrap"
          >
            <Field label="Day" className="w-20">
              <Input
                type="number"
                min={1}
                value={value.day}
                onChange={(event) =>
                  stops.change(key, { day: event.target.value })
                }
                required
              />
            </Field>
            <Field label={`Stop ${index + 1}`} className="min-w-40 flex-1">
              <Input
                value={value.description}
                onChange={(event) =>
                  stops.change(key, { description: event.target.value })
                }
                required
              />
            </Field>
            <Field
              label="Coordinates"
              className="min-w-40 flex-1"
              error={coordinatesError(value.coordinates)}
            >
              <Input
                value={value.coordinates}
                onChange={(event) =>
                  stops.change(key, { coordinates: event.target.value })
                }
                placeholder="28.2096, 83.9856"
                required
              />
            </Field>
            <div className="sm:mt-6">
              <RowButtons
                name={`stop ${index + 1}`}
                onMoveUp={index > 0 ? () => stops.moveUp(index) : undefined}
                onRemove={() => stops.remove(key)}
              />
            </div>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          onClick={() =>
            stops.add({
              day: String(stops.rows.length + 1),
              description: '',
              address: undefined,
              coordinates: '',
            })
          }
        >
          <PlusIcon />
          Add stop
        </Button>
      </FormSection>

      <FormSection
        title="Guides"
        description="To add someone to this list, give them the guide role on the Users page."
      >
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {guides.map((guide) => (
            <label
              key={guide._id}
              className="hover:bg-muted flex min-w-0 items-center gap-3 rounded-md border p-2 text-sm"
            >
              <input
                type="checkbox"
                name="guides"
                value={guide._id}
                defaultChecked={tour?.guides.some(
                  ({ _id }) => _id === guide._id,
                )}
                className="accent-primary size-4 shrink-0"
              />
              <Person person={{ name: guide.name, photo: guide.photo }} />
            </label>
          ))}
          {guides.length === 0 && (
            <p className="text-muted-foreground text-sm">No guides yet.</p>
          )}
        </div>
      </FormSection>

      <FormSection title="Itinerary" description="What happens on each day.">
        {days.rows.map(({ key, value }, index) => (
          <fieldset key={key} className="grid gap-3 rounded-md border p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">{`Day ${index + 1}`}</span>
              <RowButtons
                name={`day ${index + 1}`}
                onMoveUp={index > 0 ? () => days.moveUp(index) : undefined}
                onRemove={() => days.remove(key)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {DAY_FIELDS.map(({ name, label, example }) => (
                <Field key={name} label={label}>
                  <Input
                    value={value[name] ?? ''}
                    placeholder={example}
                    onChange={(event) =>
                      days.change(key, { [name]: event.target.value })
                    }
                    required={name === 'destination'}
                  />
                </Field>
              ))}
            </div>
          </fieldset>
        ))}
        <Button
          type="button"
          variant="outline"
          className="justify-self-start"
          onClick={() => days.add({})}
        >
          <PlusIcon />
          Add day
        </Button>
      </FormSection>

      <div className="bg-background/95 sticky bottom-0 flex justify-end gap-2 border-t py-3">
        <Button variant="outline" asChild>
          <Link href="/tours">Cancel</Link>
        </Button>
        <Button type="submit" disabled={saving || uploads > 0}>
          {submitLabel()}
        </Button>
      </div>
    </form>
  );
}
