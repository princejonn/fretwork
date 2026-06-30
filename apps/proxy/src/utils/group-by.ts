/**
 * Group items into a Map keyed by `key(item)`, preserving insertion order within
 * each group. (Stopgap until @lindorm/utils ships a groupBy.)
 */
export const groupBy = <T, K>(items: Iterable<T>, key: (item: T) => K): Map<K, T[]> => {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    const group = map.get(k);
    if (group) group.push(item);
    else map.set(k, [item]);
  }
  return map;
};
