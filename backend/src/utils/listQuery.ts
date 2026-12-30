import { z } from 'zod';
import type { Model, PopulateOptions, QueryOptions } from 'mongoose';

type FieldType = 'string' | 'number' | 'boolean' | 'date' | 'id';

export interface ListOptions {
  /** Fields that may appear in filters, `sort` and `fields`. */
  filters: Record<string, FieldType>;
  /** Extra fields that may appear in `fields` but not in filters. */
  selectable?: string[];
  /** Text fields that `?search=` looks through. */
  search?: string[];
  /** Fields added to every result, such as "+active". */
  alwaysSelect?: string;
  populate?: PopulateOptions;
  /** Options for the models' own hooks, such as `includeHidden`. */
  query?: QueryOptions;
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

/** Matches documents that contain the text in any of the fields. */
function buildSearch(value: unknown, fields: string[] = []) {
  const text = lastValue(value);
  if (!isScalar(text) || !text.trim() || !fields.length) return {};
  const pattern = text
    .trim()
    .slice(0, 100)
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return {
    $or: fields.map((field) => ({
      [field]: { $regex: pattern, $options: 'i' },
    })),
  };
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

/** Runs a filtered, sorted and paginated list query, and counts all matches. */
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

  const filter = {
    ...buildFilter(query, options),
    ...buildSearch(query.search, options.search),
    ...baseFilter,
  };
  const fields = pickFields(query.fields, selectable) || '-__v';
  // The id makes the order exact, so no row repeats or goes missing between pages.
  const sort = `${pickFields(query.sort, sortable) || '-createdAt'} -_id`;

  const find = model
    .find(filter, null, options.query)
    .sort(sort)
    .select(options.alwaysSelect ? `${fields} ${options.alwaysSelect}` : fields)
    .skip((page - 1) * limit)
    .limit(limit);
  if (options.populate) find.populate(options.populate);

  const [docs, total] = await Promise.all([
    find,
    model.countDocuments(filter, options.query as object),
  ]);
  return { docs, total };
}
