import { ArrowUpIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RowButtonsProps {
  /** Names the row for screen readers, such as "stop 2". */
  name: string;
  /** Left out for rows whose order does not matter, and for the first row. */
  onMoveUp?: () => void;
  onRemove: () => void;
}

export default function RowButtons({
  name,
  onMoveUp,
  onRemove,
}: RowButtonsProps) {
  return (
    <div className="flex">
      {onMoveUp && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Move ${name} up`}
          onClick={onMoveUp}
        >
          <ArrowUpIcon />
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Remove ${name}`}
        onClick={onRemove}
      >
        <Trash2Icon />
      </Button>
    </div>
  );
}
