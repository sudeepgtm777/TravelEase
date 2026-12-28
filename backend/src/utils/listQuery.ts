import { z } from 'zod';
import type { Model } from 'mongoose';

type FieldType = 'string' | 'number' | 'boolean' | 'date' | 'id';

export interface ListOptions {
  /** Fields that may appear in filters, `sort` and `fields`. */
  filters: Record<string, FieldType>;
  /** Extra fields that may appear in `fields` but not in filters. */
  selectable?: string[];
}

const OPERATORS = new Set(['gte', 'gt', 'lte', 'lt']);
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;

const pageNumber = z.coerce.number().int().positive();

const isScalar = (value: unknown): value is string => typeof value === 'string';

const lastValue = (value: unknown) =>
  Array.isArray(value) ? value.at(-1) : value;

/**
 * Builds a filter from query-string parameters, keeping only known fields,
 * plain values and range operators. Anything else is ignored, so a request can
 * never inject a MongoDB operator. Repeating a field matches any of the values.
 */
export function buildFilter(
  query: Record<string, unknown>,
  { filters }: ListOptions,
): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  for (const [field, value] of Object.entries(query)) {
    if (!Object.hasOwn(filters, field)) continue;

    if (isScalar(value)) {
      filter[field] = value;
    } else if (Array.isArray(value)) {
      filter[field] = { $in: value.filter(isScalar) };
    } else if (value && typeof value === 'object') {
      const range = Object.entries(value)
        .filter(([op, bound]) => OPERATORS.has(op) && isScalar(bound))
        .map(([op, bound]) => [`$${op}`, bound]);
      if (range.length) filter[field] = Object.fromEntries(range);
    }
  }

  return filter;
}

/** Keeps the allowed names from a comma-separated list such as "-price,name". */
function pickFields(value: unknown, allowed: Set<string>): string {
  const list = lastValue(value);
  if (!isScalar(list)) return '';
  return list
    .split(',')
    .map((part) => part.trim())
    .filter((part) => allowed.has(part.replace(/^-/, '')))
    .join(' ');
}

const pageValue = (value: unknown, fallback: number) => {
  const result = pageNumber.safeParse(lastValue(value));
  return result.success ? result.data : fallback;
};

/** Runs a filtered, sorted and paginated list query. */
export async function listDocuments<T>(
  model: Model<T>,
  query: Record<string, unknown>,
  options: ListOptions,
  baseFilter: Record<string, unknown> = {},
) {
  const sortable = new Set([
    ...Object.keys(options.filters),
    'createdAt',
    '_id',
  ]);
  const selectable = new Set([...sortable, ...(options.selectable ?? [])]);

  const limit = Math.min(pageValue(query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  const page = pageValue(query.page, 1);

  return model
    .find({ ...buildFilter(query, options), ...baseFilter })
    .sort(pickFields(query.sort, sortable) || '-createdAt')
    .select(pickFields(query.fields, selectable) || '-__v')
    .skip((page - 1) * limit)
    .limit(limit);
}
