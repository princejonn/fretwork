import { useEffect, useState } from "react";

/** The value, updated only after it has held still for `delay` ms — for debouncing typeahead input. */
export const useDebounced = <T>(value: T, delay = 250): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
};
