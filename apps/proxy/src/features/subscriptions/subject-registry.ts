import type { IProteusSession } from "@lindorm/proteus";
import {
  Author,
  Chart,
  Setlist,
  Song,
  SubscriptionSubject,
} from "../../proteus/postgres/entities/index.js";

// Which entity each subscription subject resolves to — the single place that maps
// a subject type to its table. Add album/genre/artist here to support more types.
const SUBJECT_ENTITY = {
  [SubscriptionSubject.Song]: Song,
  [SubscriptionSubject.Chart]: Chart,
  [SubscriptionSubject.Author]: Author,
  [SubscriptionSubject.Setlist]: Setlist,
} as const;

/** Whether the subscribed-to thing actually exists (so we don't store dangling subs). */
export const subjectExists = async (
  proteus: IProteusSession,
  subjectType: SubscriptionSubject,
  subjectId: string,
): Promise<boolean> => {
  // All we do is findOne({ id }) to check existence, and every entity has an id, so
  // narrow the union to one concrete constructor for the repository lookup.
  const entity = SUBJECT_ENTITY[subjectType] as typeof Song;
  const row = await proteus.repository(entity).findOne({ id: subjectId });
  return row != null;
};
