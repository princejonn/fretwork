/** Group an already-ordered list into consecutive sections keyed by `keyOf` — the API returns items
 *  in section order (series / role), so adjacent same-key items form a section. */
export const groupSections = <T>(
  items: T[],
  keyOf: (item: T) => string,
): Array<{ key: string; items: T[] }> => {
  const sections: Array<{ key: string; items: T[] }> = [];
  for (const item of items) {
    const key = keyOf(item);
    const last = sections[sections.length - 1];
    if (last && last.key === key) last.items.push(item);
    else sections.push({ key, items: [item] });
  }
  return sections;
};
