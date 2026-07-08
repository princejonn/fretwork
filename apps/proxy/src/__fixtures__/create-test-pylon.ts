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
};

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
  const proteus = createMockProteusSource();
  const rowsFor = (entity: any): any[] =>
    (rows as Record<string, any[]>)[entity.name] ?? [];

  // One mock session whose repository(Entity) dispatches the canned rows by name.
  const session = createMockProteusSession();
  session.repository.mockImplementation((entity: any) => {
    const repo = createMockRepository();
    repo.findPaginated.mockImplementation(
      (criteria: any, opts: any) =>
        paginate(rowsFor(entity), criteria, opts, entity.name) as never,
    );
    repo.findOne.mockImplementation(
      (criteria: any) =>
        (rowsFor(entity).find((row) => row.id === criteria?.id) ?? null) as never,
    );
    return repo;
  });
  proteus.session.mockReturnValue(session);

  const pylon = new Pylon({
    amphora: createMockAmphora(),
    logger: createMockLogger(),
    name: "@fretwork/proxy-test",
    version: "0.0.0-test",
    environment: "test",
    port: 0,
    routes: join(import.meta.dirname, "..", "routes"),
    proteus: proteus,
  });

  await pylon.start();
  return pylon;
};
