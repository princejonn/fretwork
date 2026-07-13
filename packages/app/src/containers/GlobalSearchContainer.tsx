import { SearchField } from "@fretwork/ui";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDebounced } from "../hooks/use-debounced";

/**
 * The one global search input (top bar on desktop, expanding field on mobile). Owns the live text +
 * debounce and writes it to `?q`: on `/search` it updates the param in place (keeping the facets +
 * resetting the page); from anywhere else it navigates to `/search?q=`. The Search page reads `?q`, so
 * this is the single query input for the whole app. A `lastWritten` ref distinguishes our own writes
 * from external `?q` changes (back/forward, Clear, deep links) so in-progress typing isn't clobbered.
 * Adoption only runs WHILE on /search, so drilling into a result (clicking a song) keeps the field and
 * doesn't get misread as "search cleared" — which used to wipe it and bounce back to /search.
 */
export const GlobalSearchContainer = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const onSearch = pathname === "/search";
  const urlQuery = params.get("q") ?? "";

  const [value, setValue] = useState(urlQuery);
  const lastWritten = useRef(urlQuery);

  // Adopt an EXTERNAL `?q` change (landing on /search, back/forward, Clear) into the field — but only
  // while on /search. Leaving it (into a song/artist page) drops `?q`, which must NOT clear the field.
  useEffect(() => {
    if (!onSearch) return;
    if (urlQuery !== lastWritten.current) {
      lastWritten.current = urlQuery;
      setValue(urlQuery);
    }
  }, [onSearch, urlQuery]);

  const debounced = useDebounced(value, 300);
  useEffect(() => {
    if (debounced === lastWritten.current) return; // already in the URL (our write, or adopted)
    lastWritten.current = debounced;
    if (onSearch) {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (debounced) next.set("q", debounced);
          else next.delete("q");
          next.delete("page"); // new query → page 1
          return next;
        },
        { replace: true },
      );
    } else {
      void navigate(debounced ? `/search?q=${encodeURIComponent(debounced)}` : "/search");
    }
  }, [debounced, onSearch, navigate, setParams]);

  return (
    <SearchField
      prominent
      value={value}
      onChange={setValue}
      placeholder={t("search.placeholder")}
    />
  );
};
