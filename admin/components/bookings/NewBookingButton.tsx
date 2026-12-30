'use client';

import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import type { TourOption } from '@/lib/types';
import BookingForm from './BookingForm';

export default function NewBookingButton({ tours }: { tours: TourOption[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <PlusIcon />
          Add booking
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a booking</DialogTitle>
          <DialogDescription>
            For customers who paid another way. They need to have logged in to
            the website once.
          </DialogDescription>
        </DialogHeader>
        <BookingForm tours={tours} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
