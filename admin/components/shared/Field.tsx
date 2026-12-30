import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

/** A label around one input, so the two always belong together. */
export default function Field({
  label,
  hint,
  error,
  className,
  children,
}: FieldProps) {
  return (
    <label className={cn('grid content-start gap-1.5', className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {error ? (
        <span className="text-destructive text-xs">{error}</span>
      ) : (
        hint && <span className="text-muted-foreground text-xs">{hint}</span>
      )}
    </label>
  );
}
