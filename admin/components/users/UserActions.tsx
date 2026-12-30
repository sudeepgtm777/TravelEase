'use client';

import Link from 'next/link';
import ConfirmButton from '@/components/shared/ConfirmButton';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/axios';
import type { ManagedUser } from '@/lib/types';

interface UserActionsProps {
  user: ManagedUser;
  isMe: boolean;
}

export default function UserActions({ user, isMe }: UserActionsProps) {
  const { active, name } = user;
  return (
    <div className="flex justify-end">
      <Button variant="ghost" size="sm" asChild>
        <Link href={`/bookings?user=${user._id}`}>Bookings</Link>
      </Button>
      {!isMe && (
        <ConfirmButton
          destructive={active}
          label={active ? 'Deactivate' : 'Reactivate'}
          title={`${active ? 'Deactivate' : 'Reactivate'} ${name}?`}
          description={
            active
              ? 'They are logged out and cannot log in any more. Their bookings and reviews stay. You can reactivate them at any time.'
              : 'They can log in again.'
          }
          action={() =>
            api.patch(`/admin/users/${user._id}`, { active: !active })
          }
          success={`${name} was ${active ? 'deactivated' : 'reactivated'}.`}
        />
      )}
    </div>
  );
}
