'use client';

import { SearchIcon } from 'lucide-react';
import Form from 'next/form';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';

interface FiltersProps {
  /** The page these filters belong to. */
  path: string;
  /** Shows a search box with this hint. */
  searchHint?: string;
  selects: {
    name: string;
    /** Shown while nothing is chosen, such as "All tours". */
    all: string;
    options: { value: string; label: string }[];
  }[];
  values: Record<string, string>;
}

/** Keeps the filters in the address, so they survive a reload or the back button. */
export default function Filters({
  path,
  searchHint,
  selects,
  values,
}: FiltersProps) {
  const active = Object.values(values).some(Boolean);
  return (
    <Form
      action={path}
      // Shows the new values after "Clear" or the back button.
      key={JSON.stringify(values)}
      className="flex flex-wrap items-center gap-2"
    >
      {searchHint && (
        <div className="relative w-full sm:w-64">
          <SearchIcon className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
          <Input
            type="search"
            name="search"
            className="pl-8"
            defaultValue={values.search}
            placeholder={searchHint}
            aria-label={searchHint}
          />
        </div>
      )}
      {selects.map(({ name, all, options }) => (
        <NativeSelect
          key={name}
          name={name}
          className="max-w-full min-w-36 flex-1 sm:max-w-60 sm:flex-none"
          defaultValue={values[name]}
          aria-label={all}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          <option value="">{all}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </NativeSelect>
      ))}
      {searchHint && (
        <Button type="submit" variant="outline">
          Search
        </Button>
      )}
      {active && (
        <Button variant="ghost" asChild>
          <Link href={path}>Clear</Link>
        </Button>
      )}
    </Form>
  );
}
