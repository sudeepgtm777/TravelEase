import 'server-only';
import type { TourOption } from '../types';
import { backendGet } from './backend';

export const PAGE_SIZE = 20;

type SearchParams = Record<string, string | string[] | undefined>;

/** Reads the known filters from a page's address. */
export function readFilters<Name extends string>(
  params: SearchParams,
  names: readonly Name[],
): Record<Name, string> {
  const read = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value.at(-1) : value)?.trim() ?? '';
  return Object.fromEntries(
    names.map((name) => [name, read(params[name])]),
  ) as Record<Name, string>;
}

export function readPage(params: SearchParams): number {
  const page = Number(params.page);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export async function getList<T>(
  path: string,
  params: Record<string, string>,
): Promise<{ items: T[]; total: number }> {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value),
  );
  const { data, total } = await backendGet<{
    data: { data: T[] };
    total: number;
  }>(`${path}?${query}`);
  return { items: data.data, total };
}

export const getPage = <T>(
  path: string,
  filters: Record<string, string>,
  page: number,
) =>
  getList<T>(path, {
    ...filters,
    page: String(page),
    limit: String(PAGE_SIZE),
  });

/** Every tour, for the tour filters and the booking form. */
export async function getTourOptions(): Promise<TourOption[]> {
  const { items } = await getList<TourOption>('/admin/tours', {
    sort: 'name',
    limit: '200',
    fields: 'name,price,secretTour',
  });
  return items;
}
