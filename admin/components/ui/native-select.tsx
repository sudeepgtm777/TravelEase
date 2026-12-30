import { ChevronDownIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** The browser's own select, styled like the other inputs. */
export function NativeSelect({
  className,
  ...props
}: ComponentProps<'select'>) {
  return (
    <span className={cn('relative block', className)}>
      <select
        className="border-input focus-visible:border-ring focus-visible:ring-ring/50 bg-background h-9 w-full appearance-none rounded-md border py-1 pr-8 pl-3 text-base shadow-xs outline-none focus-visible:ring-[3px] disabled:opacity-50 md:text-sm"
        {...props}
      />
      <ChevronDownIcon className="pointer-events-none absolute top-2.5 right-2.5 size-4 opacity-50" />
    </span>
  );
}
