import Link from 'next/link';
import UserPhoto from '@/components/UserPhoto';
import type { User } from '@/lib/types';
import LogoutButton from './LogoutButton';

export default function Header({ user }: { user: User | null }) {
  return (
    <header className="header">
      <div className="header__logo">
        <Link href="/">
          <img src="/img/logo.png" alt="TravelEase logo" />
        </Link>
      </div>

      <nav className="nav nav--tours">
        <Link className="nav__el" href="/">
          All tours
        </Link>
      </nav>

      <nav className="nav nav--user">
        {user ? (
          <>
            <Link className="nav__el" href="/recommendations">
              <span className="nav__text-full">Recommendations</span>
              <span className="nav__text-short">Rec</span>
            </Link>
            <LogoutButton />
            <Link className="nav__el" href="/me">
              <UserPhoto
                className="nav__user-img"
                photo={user.photo}
                alt={`Photo of ${user.name}`}
              />
              <span>{user.name.split(' ')[0]}</span>
            </Link>
          </>
        ) : (
          <>
            <Link className="nav__el" href="/login">
              Login
            </Link>
            <Link className="nav__el nav__el--cta" href="/login">
              Sign Up
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
