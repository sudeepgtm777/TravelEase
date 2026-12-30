import Link from 'next/link';
import { Button } from '@/components/ui/button';

interface PaginationProps {
  path: string;
  filters: Record<string, string>;
  page: number;
  pageSize: number;
  total: number;
}

export default function Pagination({
  path,
  filters,
  page,
  pageSize,
  total,
}: PaginationProps) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const link = (target: number) => {
    const query = new URLSearchParams(
      Object.entries(filters).filter(([, value]) => value),
    );
    query.set('page', String(target));
    return `${path}?${query}`;
  };
  const step = (label: string, target: number, enabled: boolean) =>
    enabled ? (
      <Button variant="outline" size="sm" asChild>
        <Link href={link(target)}>{label}</Link>
      </Button>
    ) : (
      <Button variant="outline" size="sm" disabled>
        {label}
      </Button>
    );

  return (
    <div className="text-muted-foreground flex items-center justify-between gap-2 text-sm">
      <span>{`${total.toLocaleString('en-US')} in total`}</span>
      {(lastPage > 1 || page > 1) && (
        <div className="flex items-center gap-2">
          {step('Previous', Math.min(page - 1, lastPage), page > 1)}
          <span>{`Page ${page} of ${lastPage}`}</span>
          {step('Next', page + 1, page < lastPage)}
        </div>
      )}
    </div>
  );
}
