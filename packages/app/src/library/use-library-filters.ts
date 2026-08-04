import {
  satisfiesPreferredInstruments,
  satisfiesRequiredInstruments,
  scannedToChartLike,
  type Settings,
} from "@fretwork/platform";
import { useMemo } from "react";
import type { LibraryEntry } from "./LibraryProvider";

/** The three negative-filter buckets — installed charts that DON'T match the user's preferences.
 *  Disjoint by construction (`failsPreferred` clears required; `notByPreferredAuthor` is orthogonal). */
export interface LibraryFilters {
  /** Miss a REQUIRED instrument/tier — the chart the user's settings say they wouldn't have downloaded. */
  failsRequired: LibraryEntry[];
  /** Clears required but misses a merely-preferred instrument/tier — installed but under-charted. */
  failsPreferred: LibraryEntry[];
  /** Matched, but authored by nobody in the user's author priority. Empty when the priority list is
   *  empty (nothing to compare) or for unmatched charts (no authorship to judge). */
  notByPreferredAuthor: LibraryEntry[];
  counts: {
    failsRequired: number;
    failsPreferred: number;
    notByPreferredAuthor: number;
  };
}

/**
 * Classify installed library charts into the negative-filter buckets, entirely client-side. Pure (only
 * `useMemo`) — reuses the same instrument/difficulty predicates as the chart pick
 * ({@link satisfiesRequiredInstruments}/{@link satisfiesPreferredInstruments}) so "would I have
 * downloaded this?" matches the download logic exactly. Authorship is judged from the resolve match's
 * authors (the scan carries none), so only matched charts can land in `notByPreferredAuthor`.
 */
export const useLibraryFilters = (
  entries: LibraryEntry[],
  settings: Settings,
): LibraryFilters =>
  useMemo(() => {
    const preferredAuthorIds = new Set(settings.authorPriority.map((a) => a.id));

    const failsRequired: LibraryEntry[] = [];
    const failsPreferred: LibraryEntry[] = [];
    const notByPreferredAuthor: LibraryEntry[] = [];

    for (const entry of entries) {
      const chart = scannedToChartLike(entry);
      if (!satisfiesRequiredInstruments(chart, settings)) {
        failsRequired.push(entry);
      } else if (!satisfiesPreferredInstruments(chart, settings)) {
        failsPreferred.push(entry);
      }

      // Orthogonal to the instrument buckets: matched charts whose authors are none of the priority list.
      // Empty priority ⇒ nothing to compare; unmatched (authors == null) ⇒ can't judge authorship.
      if (
        preferredAuthorIds.size > 0 &&
        entry.authors != null &&
        !entry.authors.some((a) => preferredAuthorIds.has(a.id))
      ) {
        notByPreferredAuthor.push(entry);
      }
    }

    return {
      failsRequired,
      failsPreferred,
      notByPreferredAuthor,
      counts: {
        failsRequired: failsRequired.length,
        failsPreferred: failsPreferred.length,
        notByPreferredAuthor: notByPreferredAuthor.length,
      },
    };
  }, [entries, settings]);
