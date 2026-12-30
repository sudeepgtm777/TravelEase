'use client';

import { useEffect, useState } from 'react';
import Person from '@/components/shared/Person';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/axios';
import type { User } from '@/lib/types';

interface CustomerPickerProps {
  customer: User | null;
  onChange: (customer: User | null) => void;
}

export default function CustomerPicker({
  customer,
  onChange,
}: CustomerPickerProps) {
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<User[]>([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!search.trim()) return;
    const request = new AbortController();
    // Waits until the typing stops.
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/admin/users', {
          params: { search, active: true, sort: 'name', limit: 5 },
          signal: request.signal,
        });
        const users: User[] = data.data.data;
        setFound(users);
        setMessage(users.length ? '' : 'Nobody found.');
      } catch (error) {
        if (!request.signal.aborted) setMessage(errorMessage(error));
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [search]);

  if (customer) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
        <Person person={customer} />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onChange(null)}
        >
          Change
        </Button>
      </div>
    );
  }

  const searching = search.trim() !== '';
  return (
    <div className="grid gap-2">
      <Input
        type="search"
        aria-label="Customer"
        placeholder="Search by name or email"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        // Enter would send the unfinished booking.
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault();
        }}
      />
      {searching && message && (
        <p className="text-muted-foreground text-xs">{message}</p>
      )}
      {searching && found.length > 0 && (
        <ul className="divide-y rounded-md border text-sm">
          {found.map((user) => (
            <li key={user._id}>
              <button
                type="button"
                className="hover:bg-muted w-full p-2"
                onClick={() => onChange(user)}
              >
                <Person person={user} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
