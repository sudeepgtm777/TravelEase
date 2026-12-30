'use client';

import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import Field from '@/components/shared/Field';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { useAction } from '@/hooks/use-action';
import { api } from '@/lib/axios';
import type { TourOption, User } from '@/lib/types';
import CustomerPicker from './CustomerPicker';

interface BookingFormProps {
  tours: TourOption[];
  onDone: () => void;
}

export default function BookingForm({ tours, onDone }: BookingFormProps) {
  const { busy, run } = useAction();
  const [customer, setCustomer] = useState<User | null>(null);
  const [price, setPrice] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customer) {
      toast.error('Please choose a customer.');
      return;
    }
    const form = new FormData(event.currentTarget);
    const booking = {
      user: customer._id,
      tour: form.get('tour'),
      price: Number(price),
      paid: form.has('paid'),
    };
    const saved = await run(
      () => api.post('/bookings', booking),
      'The booking was added.',
    );
    if (saved) onDone();
  };

  return (
    <form onSubmit={submit} className="grid min-w-0 gap-4">
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Customer</span>
        <CustomerPicker customer={customer} onChange={setCustomer} />
      </div>
      <Field label="Tour">
        <NativeSelect
          name="tour"
          defaultValue=""
          required
          onChange={(event) => {
            const tour = tours.find(({ _id }) => _id === event.target.value);
            setPrice(String(tour?.price ?? ''));
          }}
        >
          <option value="" disabled>
            Choose a tour
          </option>
          {tours.map((tour) => (
            <option key={tour._id} value={tour._id}>
              {tour.secretTour ? `${tour.name} (hidden)` : tour.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Price (Rs)">
        <Input
          type="number"
          min={0}
          step="any"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          required
        />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="paid"
          defaultChecked
          className="accent-primary size-4"
        />
        Already paid
      </label>
      <DialogFooter>
        <Button type="submit" disabled={busy}>
          Save booking
        </Button>
      </DialogFooter>
    </form>
  );
}
