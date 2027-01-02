'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import UserPhoto from '@/components/UserPhoto';
import type { User } from '@/lib/types';
import LogoutButton from './LogoutButton';

export default function HeaderMenu({ user }: { user: User | null }) {
  const pathname = usePathname();
  const menuId = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('menu-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('menu-open');
    };
  }, [open]);

  return (
    <>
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
              <span className="nav__user-name">{user.name.split(' ')[0]}</span>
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

      <button
        type="button"
        className="header__menu-btn"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((value) => !value)}
      >
        <span />
        <span />
        <span />
      </button>

      <div
        className={`header__drawer${open ? ' header__drawer--open' : ''}`}
        id={menuId}
        aria-hidden={!open}
      >
        <button
          type="button"
          className="header__drawer-backdrop"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
        <nav className="header__drawer-panel" aria-label="Site">
          <div className="header__drawer-top">
            {user ? (
              <Link className="header__drawer-user" href="/me">
                <UserPhoto
                  className="nav__user-img"
                  photo={user.photo}
                  alt={`Photo of ${user.name}`}
                />
                <span>{user.name.split(' ')[0]}</span>
              </Link>
            ) : (
              <span className="header__drawer-title">Menu</span>
            )}
            <button
              type="button"
              className="header__drawer-close"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>

          <Link className="header__drawer-link" href="/">
            All tours
          </Link>
          {user ? (
            <>
              <Link className="header__drawer-link" href="/recommendations">
                Recommendations
              </Link>
              <Link className="header__drawer-link" href="/me">
                Account
              </Link>
              <Link className="header__drawer-link" href="/my-tours">
                My bookings
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link className="header__drawer-link" href="/login">
                Login
              </Link>
              <Link className="header__drawer-link" href="/login">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </>
  );
}
