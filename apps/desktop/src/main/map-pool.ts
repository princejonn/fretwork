/** Run `worker` over `items` with at most `limit` in flight, returning the results in `items` order.
 *  Keeps the heavy main-process file work (library scan, lyrics injection) from opening thousands of
 *  file handles at once. */
export const mapPool = async <T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> => {
  const results: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const idx = next++;
        results[idx] = await worker(items[idx], idx);
      }
    }),
  );
  return results;
};
