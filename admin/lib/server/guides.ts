import 'server-only';
import type { Guide } from '../types';
import { getList } from './lists';

/** Everyone who can be chosen as the guide of a tour. */
export async function getGuides(): Promise<Guide[]> {
  const lists = await Promise.all(
    ['guide', 'lead-guide'].map((role) =>
      getList<Guide>('/admin/users', {
        role,
        active: 'true',
        sort: 'name',
        limit: '200',
      }),
    ),
  );
  return lists.flatMap(({ items }) => items);
}
