import type { Metadata } from 'next';
import Link from 'next/link';
import PasswordForm from '@/components/account/PasswordForm';
import ProfileForm from '@/components/account/ProfileForm';
import Icon from '@/components/Icon';
import { requireUser } from '@/lib/server/session';

export const metadata: Metadata = { title: 'Your Account info' };

interface NavItemProps {
  href: string;
  text: string;
  icon: string;
  active?: boolean;
}

function NavItem({ href, text, icon, active }: NavItemProps) {
  return (
    <li className={active ? 'side-nav--active' : undefined}>
      <Link href={href}>
        <Icon name={icon} />
        {text}
      </Link>
    </li>
  );
}

export default async function AccountPage() {
  const user = await requireUser('/me');

  return (
    <main className="main">
      <div className="user-view">
        <nav className="user-view__menu">
          <ul className="side-nav">
            <NavItem href="/me" text="Settings" icon="settings" active />
            <NavItem href="/my-tours" text="My bookings" icon="briefcase" />
          </ul>
          {user.role === 'admin' && (
            <div className="admin-nav">
              <h5 className="admin-nav__heading">Admin</h5>
              <ul className="side-nav">
                <NavItem href="/" text="Manage tours" icon="map" />
              </ul>
            </div>
          )}
        </nav>

        <div className="user-view__content">
          <div className="user-view__form-container">
            <h2 className="heading-secondary ma-bt-md">
              Your account settings
            </h2>
            <ProfileForm user={user} />
          </div>
          <div className="line">&nbsp;</div>
          <div className="user-view__form-container">
            <h2 className="heading-secondary ma-bt-md">Password change</h2>
            <PasswordForm />
          </div>
        </div>
      </div>
    </main>
  );
}
