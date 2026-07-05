import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Bind a debounced text filter to the URL `?q=` (shareable, back/forward-safe). Returns the live
 * input value + setter (for the field) and the debounced value (for the query). Basic per-page
 * browse filtering only — advanced search lives on its own screen.
 */
export const useSearchFilter = (delay = 300) => {
  const [params, setParams] = useSearchParams();
  const urlValue = params.get("q") ?? "";
  const [value, setValue] = useState(urlValue);
  const [debounced, setDebounced] = useState(urlValue);

  useEffect(() => {
    const id = setTimeout(() => {
      setDebounced(value);
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set("q", value);
          else next.delete("q");
          return next;
        },
        { replace: true },
      );
    }, delay);
    return () => clearTimeout(id);
  }, [value, delay, setParams]);

  return { value, setValue, search: debounced };
};
