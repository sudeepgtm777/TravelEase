import { Badge } from '@/components/ui/badge';

export default function PaidBadge({ paid }: { paid: boolean }) {
  return (
    <Badge variant={paid ? 'secondary' : 'outline'}>
      {paid ? 'Paid' : 'Not paid'}
    </Badge>
  );
}
