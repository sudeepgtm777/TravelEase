'use client';

import { useState } from 'react';
import ConfirmDialog from '@/components/shared/ConfirmDialog';
import { NativeSelect } from '@/components/ui/native-select';
import { useAction } from '@/hooks/use-action';
import { api } from '@/lib/axios';
import { type ManagedUser, USER_ROLES, type UserRole } from '@/lib/types';

const GUIDE =
  'You can choose them as the guide of a tour. Guides cannot write reviews.';

const EFFECTS: Record<UserRole, string> = {
  user: 'They can book tours and write reviews.',
  guide: GUIDE,
  'lead-guide': GUIDE,
  admin: 'They can use this admin panel and change everything in it.',
};

interface RoleSelectProps {
  user: ManagedUser;
  disabled: boolean;
}

export default function RoleSelect({ user, disabled }: RoleSelectProps) {
  const { busy, run } = useAction();
  /** The chosen role, while it waits for confirmation. */
  const [role, setRole] = useState<UserRole>();

  const confirm = async () => {
    await run(
      () => api.patch(`/admin/users/${user._id}`, { role }),
      `${user.name} now has the role ${role}.`,
    );
    setRole(undefined);
  };

  return (
    <>
      <NativeSelect
        className="w-32"
        aria-label={`Role of ${user.name}`}
        value={user.role}
        disabled={disabled || busy}
        onChange={(event) => setRole(event.target.value as UserRole)}
      >
        {USER_ROLES.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </NativeSelect>
      {role && (
        <ConfirmDialog
          onClose={() => setRole(undefined)}
          onConfirm={confirm}
          title={`Change the role of ${user.name} to ${role}?`}
          description={
            user.role === 'admin'
              ? `${EFFECTS[role]} If their email is in the ADMIN_EMAILS setting, they become admin again at their next login.`
              : EFFECTS[role]
          }
          confirmLabel="Change role"
          busy={busy}
        />
      )}
    </>
  );
}
