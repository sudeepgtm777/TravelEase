import { Loader2Icon } from 'lucide-react';

export default function Loading() {
  return (
    <div className="flex flex-1 items-center justify-center" role="status">
      <Loader2Icon className="text-muted-foreground size-6 animate-spin" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
