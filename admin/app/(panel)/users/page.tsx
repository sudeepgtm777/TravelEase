import type { Metadata } from 'next';
import Page from '@/components/layout/Page';
import DataTable from '@/components/shared/DataTable';
import Filters from '@/components/shared/Filters';
import Pagination from '@/components/shared/Pagination';
import Person from '@/components/shared/Person';
import { Badge } from '@/components/ui/badge';
import RoleSelect from '@/components/users/RoleSelect';
import UserActions from '@/components/users/UserActions';
import {
  getPage,
  PAGE_SIZE,
  readFilters,
  readPage,
} from '@/lib/server/lists';
import { requireAdmin } from '@/lib/server/session';
import { type ManagedUser, USER_ROLES } from '@/lib/types';

export const metadata: Metadata = { title: 'Users' };

export default async function UsersPage({ searchParams }: PageProps<'/users'>) {
  const admin = await requireAdmin('/users');
  const params = await searchParams;
  const filters = readFilters(params, ['search', 'role', 'active']);
  const page = readPage(params);
  const { items, total } = await getPage<ManagedUser>(
    '/admin/users',
    filters,
    page,
  );

  return (
    <Page title="Users">
      <Filters
        path="/users"
        searchHint="Search by name or email"
        values={filters}
        selects={[
          {
            name: 'role',
            all: 'All roles',
            options: USER_ROLES.map((role) => ({ value: role, label: role })),
          },
          {
            name: 'active',
            all: 'Active and deactivated',
            options: [
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Deactivated' },
            ],
          },
        ]}
      />
      <DataTable
        headings={['User', 'Role', 'Status', '']}
        empty="No users found."
        rows={items.map((user) => {
          const isMe = user._id === admin._id;
          return {
            key: user._id,
            cells: [
              <Person
                key="person"
                person={user}
                badge={isMe && <Badge variant="outline">You</Badge>}
              />,
              <RoleSelect key="role" user={user} disabled={isMe} />,
              <Badge
                key="status"
                variant={user.active ? 'secondary' : 'outline'}
              >
                {user.active ? 'Active' : 'Deactivated'}
              </Badge>,
              <UserActions key="actions" user={user} isMe={isMe} />,
            ],
          };
        })}
      />
      <Pagination
        path="/users"
        filters={filters}
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
      />
    </Page>
  );
}
