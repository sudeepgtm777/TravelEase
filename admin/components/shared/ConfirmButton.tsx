'use client';

import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import ConfirmDialog from './ConfirmDialog';

interface ConfirmButtonProps {
  label: string;
  title: string;
  description: ReactNode;
  action: () => Promise<unknown>;
  success: string;
  destructive?: boolean;
}

/** A small table button that asks before it does anything. */
export default function ConfirmButton({
  label,
  title,
  description,
  action,
  success,
  destructive,
}: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const { busy, run } = useAction();

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className={destructive ? 'text-destructive' : undefined}
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      {open && (
        <ConfirmDialog
          onClose={() => setOpen(false)}
          onConfirm={async () => {
            await run(action, success);
            setOpen(false);
          }}
          title={title}
          description={description}
          confirmLabel={label}
          destructive={destructive}
          busy={busy}
        />
      )}
    </>
  );
}
