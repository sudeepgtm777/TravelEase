'use client';

import { useRouter } from 'next/navigation';
import { showAlert } from '@/lib/alerts';
import { authApi } from '@/lib/axios';

export default function LogoutButton() {
  const router = useRouter();

  const logout = async () => {
    try {
      await authApi.post('/logout');
      router.push('/login');
      router.refresh();
    } catch {
      showAlert('error', 'Error logging out, try again!');
    }
  };

  return (
    <button
      type="button"
      className="nav__el nav__el--logout"
      onClick={logout}
    >
      Log Out
    </button>
  );
}
