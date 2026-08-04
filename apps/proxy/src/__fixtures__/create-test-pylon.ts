import { createMockAmphora } from "@lindorm/amphora/mocks/vitest";
import { createMockLogger } from "@lindorm/logger/mocks/vitest";
import {
  createMockProteusSession,
  createMockProteusSource,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { Pylon } from "@lindorm/pylon";
import { join } from "node:path";

/** Canned rows per entity name, served by the stub's findPaginated. */
export type BrowseRows = {
  Artist?: unknown[];
  Album?: unknown[];
  Genre?: unknown[];
  Song?: unknown[];
  SongLyrics?: unknown[];
};

/** Scalar equality on every key of the criteria — so `{ id }` and `{ songId, status }` both work — plus
 *  the two operators the batch reads use: `$in` (a batch of ids) and `$neq: null` (proteus compiles it
 *  to `IS NOT NULL`). Anything richer belongs in a live query, not this stub. */
const matches = (row: any, criteria: any): boolean =>
  Object.entries(criteria ?? {}).every(([key, value]) => {
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      const ops = value as Record<string, unknown>;
      if ("$in" in ops && !(ops.$in as unknown[]).includes(row[key])) return false;
      if ("$neq" in ops) {
        if (ops.$neq === null && row[key] === null) return false;
        if (ops.$neq !== null && row[key] === ops.$neq) return false;
      }
      return true;
    }
    return row[key] === value;
  });

const paginate = (rows: any[], criteria: any, opts: any, entityName: string) => {
  const page = opts?.page ?? 1;
  const pageSize = opts?.pageSize ?? 50;
  // mirror the one filter a handler sets — Album narrowed by artistId
  const filtered =
    entityName === "Album" && criteria?.artistId
      ? rows.filter((row) => row.artistId === criteria.artistId)
      : rows;
  const total = filtered.length;
  return {
    data: filtered.slice((page - 1) * pageSize, page * pageSize),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
    hasMore: page * pageSize < total,
  };
};

/**
 * A started Pylon wired to the real route tree, but backed by an in-memory
 * proteus stub whose `findPaginated` serves the supplied rows (keyed by entity
 * name; the stub does not sort — ordering is the DB's job, exercised live).
 * Auth/session/rate-limit are left off. Drive it with supertest against
 * `pylon.callback`, then `pylon.stop()`.
 */
export const createTestPylon = async (rows: BrowseRows = {}): Promise<Pylon> => {
  const proteus = await createMockProteusSource();
  const rowsForName = (name: string): any[] =>
    (rows as Record<string, any[]>)[name] ?? [];

  // A repo whose reads serve the canned rows for one entity NAME (the behavior only
  // depends on `entity.name`). Built with `await` OUTSIDE the sync repository() callback.
  const buildRepo = async (name: string) => {
    const repo = await createMockRepository();
    repo.findPaginated.mockImplementation(
      (criteria: any, opts: any) =>
        paginate(rowsForName(name), criteria, opts, name) as never,
    );
    repo.findOne.mockImplementation(
      (criteria: any) =>
        (rowsForName(name).find((row) => matches(row, criteria)) ?? null) as never,
    );
    repo.find.mockImplementation(
      (criteria: any) =>
        rowsForName(name).filter((row) => matches(row, criteria)) as never,
    );
    return repo;
  };

  // Pre-build a cached repo per supplied entity name + a shared empty fallback, then let
  // the sync repository() callback just look them up by name.
  const repoByName = new Map<string, Awaited<ReturnType<typeof buildRepo>>>();
  for (const name of Object.keys(rows)) {
    repoByName.set(name, await buildRepo(name));
  }
  const emptyRepo = await buildRepo("__none__");

  // One mock session whose repository(Entity) dispatches the canned rows by name.
  const session = await createMockProteusSession();
  session.repository.mockImplementation(
    (entity: any) => repoByName.get(entity.name) ?? emptyRepo,
  );
  proteus.session.mockReturnValue(session);

  const pylon = new Pylon({
    amphora: createMockAmphora(),
    logger: createMockLogger(),
    name: "@fretwork/proxy-test",
    version: "0.0.0-test",
    environment: "test",
    port: 0,
    routes: join(import.meta.dirname, "..", "routes"),
    db: proteus,
  });

  await pylon.start();
  return pylon;
};
