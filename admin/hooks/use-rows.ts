import { useState } from 'react';

let lastKey = 0;
const withKey = <T>(value: T) => ({ key: (lastKey += 1), value });

/** State for a part of a form where rows can be added, moved and removed. */
export function useRows<T>(initial: T[]) {
  const [rows, setRows] = useState(() => initial.map((row) => withKey(row)));

  return {
    rows,
    values: rows.map(({ value }) => value),
    add: (value: T) => setRows((old) => [...old, withKey(value)]),
    remove: (key: number) =>
      setRows((old) => old.filter((row) => row.key !== key)),
    change: (key: number, changes: Partial<T>) =>
      setRows((old) =>
        old.map((row) =>
          row.key === key
            ? { ...row, value: { ...row.value, ...changes } }
            : row,
        ),
      ),
    moveUp: (index: number) =>
      setRows((old) => {
        const next = [...old];
        [next[index - 1], next[index]] = [next[index], next[index - 1]];
        return next;
      }),
  };
}
