import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, test, vi } from "vitest";
import type { Deal, Stage } from "../../api/client";
import {
  boardOf,
  boardReducer,
  boardTotals,
  columnTotals,
  lateCount,
  visibleIds,
  type BoardAction,
  type BoardState,
} from "./boardState";
import { useBoard } from "./useBoard";

const deal = (id: number, stage: Stage, value: number, more: Partial<Deal> = {}): Deal => {
  const probability = { new: 10, qualified: 25, proposal: 50, negotiation: 75, won: 100, lost: 0 }[stage];
  return {
    id,
    name: `Deal ${id}`,
    organization_id: 1,
    organization_name: "Acme",
    main_contact_id: null,
    main_contact_name: null,
    stage,
    value,
    probability,
    close_date: null,
    position: 0,
    expected_revenue: (value * probability) / 100,
    is_late: false,
    ...more,
  };
};
const DEALS = [
  deal(1, "new", 100),
  deal(2, "new", 200, { is_late: true, close_date: "2026-12-01" }),
  deal(3, "new", 300),
  deal(4, "new", 400, { is_late: true, close_date: "2026-11-01" }),
  deal(5, "proposal", 1000, { close_date: "2026-12-31" }),
  deal(6, "won", 5000, { close_date: "2026-12-05" }),
];
const run = (state: BoardState, ...actions: BoardAction[]) => actions.reduce(boardReducer, state);
const start = boardOf(DEALS);

describe("moving a card", () => {
  test("within a column, to the top, the middle and the bottom", () => {
    const place = (id: number, next: number, after: boolean) =>
      run(start, { type: "lift", id }, { type: "place", id, stage: "new", next: { id: next, after } }, { type: "drop" })
        .columns.new;
    expect(place(3, 1, false)).toEqual([3, 1, 2, 4]);
    expect(place(1, 2, true)).toEqual([2, 1, 3, 4]);
    expect(place(1, 4, true)).toEqual([2, 3, 4, 1]);
  });

  test("to another column, and into an empty one", () => {
    const moved = run(
      start,
      { type: "lift", id: 2 },
      { type: "place", id: 2, stage: "proposal", next: { id: 5, after: false } },
      { type: "drop" },
    );
    expect(moved.columns.new).toEqual([1, 3, 4]);
    expect(moved.columns.proposal).toEqual([2, 5]);
    expect(moved.deals[2]).toMatchObject({ stage: "proposal", probability: 50, expected_revenue: 100, is_late: true });
    const lost = run(start, { type: "lift", id: 2 }, { type: "place", id: 2, stage: "lost" }, { type: "drop" });
    expect(lost.columns.lost).toEqual([2]);
    expect(lost.deals[2]).toMatchObject({ probability: 0, is_late: false });
  });

  test("the totals change when it's dropped, and only open deals count on the board", () => {
    expect(boardTotals(start)).toEqual({ count: 5, value: 2000, expected: 600 });
    expect(columnTotals(start, "won")).toEqual({ count: 1, value: 5000, expected: 5000 });
    const over = run(start, { type: "lift", id: 5 }, { type: "place", id: 5, stage: "won" });
    expect(boardTotals(over)).toEqual(boardTotals(start));
    const dropped = run(over, { type: "drop" });
    expect(columnTotals(dropped, "proposal")).toEqual({ count: 0, value: 0, expected: 0 });
    expect(columnTotals(dropped, "won")).toEqual({ count: 2, value: 6000, expected: 6000 });
    expect(boardTotals(dropped)).toEqual({ count: 4, value: 1000, expected: 100 });
  });

  test("the server's list waits while a card is dragged or saved", () => {
    const dragging = run(start, { type: "lift", id: 1 });
    expect(run(dragging, { type: "load", deals: [] })).toBe(dragging);
    const saving = run(dragging, { type: "place", id: 1, stage: "lost" }, { type: "drop" });
    expect(run(saving, { type: "load", deals: [] })).toBe(saving);
    expect(run(saving, { type: "saved" }, { type: "load", deals: DEALS })).toEqual(start);
  });

  test("dropped where it was, nothing is saved", () => {
    expect(run(start, { type: "lift", id: 1 }, { type: "drop" }).saving).toBe(0);
  });
});

describe("filters", () => {
  test("they hide cards without changing the totals", () => {
    expect(visibleIds(start, "new", "all", "2026-12-23")).toEqual([1, 2, 3, 4]);
    expect(visibleIds(start, "new", "late", "2026-12-23")).toEqual([2, 4]);
    expect(visibleIds(start, "new", "month", "2026-12-23")).toEqual([2]);
    expect(visibleIds(start, "proposal", "month", "2026-12-23")).toEqual([5]);
    expect(visibleIds(start, "won", "month", "2026-12-23")).toEqual([]); // already closed
    expect(lateCount(start)).toBe(2);
    expect(columnTotals(start, "new").count).toBe(4);
  });

  test("a card dropped beside a visible one lands beside it among the hidden ones too", () => {
    // Only 2 and 4 show. 5 goes before 4, so after the hidden 3.
    const moved = run(
      start,
      { type: "lift", id: 5 },
      { type: "place", id: 5, stage: "new", next: { id: 4, after: false } },
    );
    expect(moved.columns.new).toEqual([1, 2, 3, 5, 4]);
  });
});

describe("saving", () => {
  function show(answerMove: () => Response | Promise<Response>) {
    const sent: unknown[] = [];
    let server = DEALS;
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (init.method !== "PATCH") return new Response(JSON.stringify(server));
      sent.push([url.split("?")[0], JSON.parse(String(init.body))]);
      return answerMove();
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const hook = renderHook(() => useBoard(), { wrapper });
    return { ...hook, sent, setServer: (deals: Deal[]) => (server = deals) };
  }
  async function dragToWon(result: { current: ReturnType<typeof useBoard> }) {
    await waitFor(() => expect(result.current.loaded).toBe(true));
    act(() => result.current.dispatch({ type: "lift", id: 5 }));
    act(() => result.current.dispatch({ type: "place", id: 5, stage: "won", next: { id: 6, after: false } }));
    act(() => result.current.drop());
  }

  test("the move shows before the server answers, and the server's answer then counts", async () => {
    let answer!: (response: Response) => void;
    const { result, sent, setServer } = show(() => new Promise((resolve) => (answer = resolve)));
    await dragToWon(result);
    expect(result.current.state.columns.won).toEqual([5, 6]);
    expect(boardTotals(result.current.state).count).toBe(4);
    await waitFor(() => expect(sent).toEqual([["/api/deals/5/move", { stage: "won", index: 0 }]]));
    const won = [deal(6, "won", 5000), { ...deal(5, "won", 1000), name: "From the server" }];
    setServer([...DEALS.slice(0, 4), ...won]);
    answer(
      new Response(
        JSON.stringify([
          { stage: "proposal", deals: [] },
          { stage: "won", deals: won },
        ]),
      ),
    );
    await waitFor(() => expect(result.current.state.deals[5].name).toBe("From the server"));
    expect(result.current.state.columns.won).toEqual([6, 5]);
  });

  test("the card goes back if the server says no", async () => {
    const { result } = show(() => new Response(JSON.stringify({ detail: "No" }), { status: 500 }));
    await dragToWon(result);
    expect(result.current.state.columns.won).toEqual([5, 6]);
    await waitFor(() => expect(result.current.state.columns.proposal).toEqual([5]));
    expect(result.current.state.columns.won).toEqual([6]);
    expect(boardTotals(result.current.state)).toEqual(boardTotals(start));
  });
});
