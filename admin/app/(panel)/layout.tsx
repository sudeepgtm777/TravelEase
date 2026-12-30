import type { ReactNode } from 'react';
import AppSidebar from '@/components/layout/AppSidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { getCurrentUser } from '@/lib/server/session';

export default async function PanelLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  // The page sends everyone else to log in, and back to the right address.
  if (user?.role !== 'admin') return children;

  return (
    <SidebarProvider>
      <AppSidebar user={user} />
      <SidebarInset className="min-w-0">{children}</SidebarInset>
    </SidebarProvider>
  );
}
