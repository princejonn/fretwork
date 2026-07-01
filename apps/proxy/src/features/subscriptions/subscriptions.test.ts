import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it } from "vitest";
import {
  Author,
  Chart,
  Setlist,
  Song,
  SubscriptionSubject,
  UserSubscription,
} from "../../proteus/postgres/entities/index.js";
import { listSubscriptionsHandler } from "./handlers/list-subscriptions-handler.js";
import { subscribeHandler } from "./handlers/subscribe-handler.js";
import { unsubscribeHandler } from "./handlers/unsubscribe-handler.js";

type Repos = Partial<{
  sub: ReturnType<typeof createMockRepository>;
  chart: ReturnType<typeof createMockRepository>;
  song: ReturnType<typeof createMockRepository>;
  author: ReturnType<typeof createMockRepository>;
  setlist: ReturnType<typeof createMockRepository>;
}>;

const proteusWith = (repos: Repos) => {
  const proteus = createMockProteusSession();
  proteus.repository.mockImplementation((entity: unknown) => {
    if (entity === UserSubscription) return repos.sub!;
    if (entity === Chart) return repos.chart!;
    if (entity === Song) return repos.song!;
    if (entity === Author) return repos.author!;
    if (entity === Setlist) return repos.setlist!;
    throw new Error("unexpected entity");
  });
  return proteus;
};

const ctxWith = (proteus: unknown, data: unknown) =>
  ({ state: { auth: { user: { id: "usr_1" } } }, proteus, data }) as never;

const page = (data: unknown[]) => ({
  data,
  total: data.length,
  page: 1,
  pageSize: 50,
  totalPages: 1,
  hasMore: false,
});

describe("subscribeHandler", () => {
  it("subscribes to an existing subject (idempotent on repeat)", async () => {
    const chart = createMockRepository();
    chart.findOne.mockResolvedValue({ id: "cht_1" } as never);
    const sub = createMockRepository();
    sub.findOne.mockResolvedValue(null);

    const result = await subscribeHandler(
      ctxWith(proteusWith({ chart, sub }), {
        subjectType: SubscriptionSubject.Chart,
        subjectId: "cht_1",
      }),
    );
    expect(result?.body).toEqual({ ok: true, subscribed: true });
    expect(sub.save).toHaveBeenCalled();
  });

  it("is a no-op when already subscribed", async () => {
    const author = createMockRepository();
    author.findOne.mockResolvedValue({ id: "aut_1" } as never);
    const sub = createMockRepository();
    sub.findOne.mockResolvedValue({ id: "usb_1" } as never);

    const result = await subscribeHandler(
      ctxWith(proteusWith({ author, sub }), {
        subjectType: SubscriptionSubject.Author,
        subjectId: "aut_1",
      }),
    );
    expect(result?.body).toEqual({ ok: true, subscribed: false });
    expect(sub.save).not.toHaveBeenCalled();
  });

  it("404s when the subject does not exist", async () => {
    const setlist = createMockRepository();
    setlist.findOne.mockResolvedValue(null);
    const sub = createMockRepository();

    await expect(
      subscribeHandler(
        ctxWith(proteusWith({ setlist, sub }), {
          subjectType: SubscriptionSubject.Setlist,
          subjectId: "stl_nope",
        }),
      ),
    ).rejects.toMatchObject({ code: "subject_not_found" });
    expect(sub.save).not.toHaveBeenCalled();
  });
});

describe("unsubscribeHandler", () => {
  it("removes an existing subscription", async () => {
    const sub = createMockRepository();
    sub.findOne.mockResolvedValue({ id: "usb_1" } as never);
    await unsubscribeHandler(
      ctxWith(proteusWith({ sub }), {
        subjectType: SubscriptionSubject.Song,
        subjectId: "sng_1",
      }),
    );
    expect(sub.delete).toHaveBeenCalledWith({ id: "usb_1" });
  });

  it("404s when not subscribed", async () => {
    const sub = createMockRepository();
    sub.findOne.mockResolvedValue(null);
    await expect(
      unsubscribeHandler(
        ctxWith(proteusWith({ sub }), {
          subjectType: SubscriptionSubject.Song,
          subjectId: "sng_x",
        }),
      ),
    ).rejects.toMatchObject({ code: "not_subscribed" });
  });
});

describe("listSubscriptionsHandler", () => {
  it("lists a single type, newest first, projecting the subject reference", async () => {
    const sub = createMockRepository();
    sub.findPaginated.mockResolvedValue(
      page([
        {
          id: "usb_1",
          subjectType: SubscriptionSubject.Author,
          subjectId: "aut_1",
          createdAt: new Date("2026-02-02"),
        },
      ]) as never,
    );

    const result = await listSubscriptionsHandler(
      ctxWith(proteusWith({ sub }), {
        type: SubscriptionSubject.Author,
        page: 1,
        pageSize: 50,
      }),
    );
    expect(sub.findPaginated).toHaveBeenCalledWith(
      { userId: "usr_1", subjectType: SubscriptionSubject.Author },
      { order: { createdAt: "DESC" }, page: 1, pageSize: 50 },
    );
    if (!result?.body) throw new Error("no body");
    expect(result.body.data).toEqual([
      {
        id: "usb_1",
        subjectType: SubscriptionSubject.Author,
        subjectId: "aut_1",
        subscribedAt: new Date("2026-02-02"),
      },
    ]);
  });

  it("lists all types when no filter is given", async () => {
    const sub = createMockRepository();
    sub.findPaginated.mockResolvedValue(page([]) as never);
    await listSubscriptionsHandler(
      ctxWith(proteusWith({ sub }), { page: 1, pageSize: 50 }),
    );
    expect(sub.findPaginated).toHaveBeenCalledWith(
      { userId: "usr_1" },
      { order: { createdAt: "DESC" }, page: 1, pageSize: 50 },
    );
  });
});
