import Link from 'next/link';
import type { User } from '@/lib/types';
import HeaderMenu from './HeaderMenu';

export default function Header({ user }: { user: User | null }) {
  return (
    <header className="header">
      <div className="header__logo">
        <Link href="/">
          <img src="/img/logo.png" alt="TravelEase logo" />
        </Link>
      </div>
      <HeaderMenu user={user} />
    </header>
  );
}
