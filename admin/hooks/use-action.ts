'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/axios';

/** Runs a change, reports how it went and reloads what the page shows. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const run = async (
    action: () => Promise<unknown>,
    success: string,
  ): Promise<boolean> => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      router.refresh();
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { busy, run };
}
