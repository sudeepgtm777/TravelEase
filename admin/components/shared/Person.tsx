import type { ReactNode } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { userPhotoUrl } from '@/lib/photos';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0]?.toUpperCase())
    .join('');

interface PersonProps {
  person: { name: string; photo: string; email?: string } | null;
  /** Shown next to the name. */
  badge?: ReactNode;
}

/** Picture, name and email. The initials show when a picture cannot load. */
export default function Person({ person, badge }: PersonProps) {
  if (!person) {
    return <span className="text-muted-foreground">Former user</span>;
  }
  return (
    <span className="flex min-w-0 items-center gap-2 text-left">
      <Avatar>
        <AvatarImage
          src={userPhotoUrl(person.photo)}
          alt=""
          referrerPolicy="no-referrer"
        />
        <AvatarFallback className="text-xs">
          {initials(person.name)}
        </AvatarFallback>
      </Avatar>
      <span className="grid min-w-0 leading-tight">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-medium">{person.name}</span>
          {badge}
        </span>
        {person.email && (
          <span className="text-muted-foreground truncate text-xs">
            {person.email}
          </span>
        )}
      </span>
    </span>
  );
}
