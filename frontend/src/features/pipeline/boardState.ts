import type { Deal, Stage } from "../../api/client";
import { stageInfo, STAGES } from "../../lib/stages";

/**
 * The board while it's on screen. A move shows here at once, before the server
 * answers. The server's list replaces it as soon as nothing is being dragged or saved.
 */
export type BoardState = {
  /** The ids of each column's deals, in order. While a card is dragged, it sits where it would land. */
  columns: Record<Stage, number[]>;
  /** The deals themselves. A deal's stage changes when it's dropped, and the totals follow that. */
  deals: Record<number, Deal>;
  /** The card being dragged, and where it was picked up. */
  dragging: { id: number; stage: Stage; index: number } | null;
  /** How many moves the server hasn't answered yet. */
  saving: number;
};

export type BoardAction =
  | { type: "load"; deals: Deal[] }
  | { type: "lift"; id: number }
  | { type: "place"; id: number; stage: Stage; next?: { id: number; after: boolean } }
  | { type: "drop" }
  | { type: "cancel" }
  | { type: "saved" };

export type Filter = "all" | "late" | "month";
export type Totals = { count: number; value: number; expected: number };

const byStage = <T>(make: (stage: Stage) => T) =>
  Object.fromEntries(STAGES.map(({ key }) => [key, make(key)])) as Record<Stage, T>;

/** The deals arrive in board order. */
export function boardOf(deals: Deal[]): BoardState {
  return {
    columns: byStage((stage) => deals.filter((deal) => deal.stage === stage).map((deal) => deal.id)),
    deals: Object.fromEntries(deals.map((deal) => [deal.id, deal])),
    dragging: null,
    saving: 0,
  };
}

export const stageOf = (state: BoardState, id: number): Stage =>
  STAGES.find(({ key }) => state.columns[key].includes(id))!.key;

/** Where the dragged card is now, if that isn't where it was picked up. */
export function pendingMove(state: BoardState): { id: number; stage: Stage; index: number } | null {
  if (!state.dragging) return null;
  const { id, stage: oldStage, index: oldIndex } = state.dragging;
  const stage = stageOf(state, id);
  const index = state.columns[stage].indexOf(id);
  return stage === oldStage && index === oldIndex ? null : { id, stage, index };
}

export function boardReducer(state: BoardState, action: BoardAction): BoardState {
  switch (action.type) {
    case "load":
      return state.dragging || state.saving ? state : boardOf(action.deals);
    case "lift": {
      const stage = stageOf(state, action.id);
      return { ...state, dragging: { id: action.id, stage, index: state.columns[stage].indexOf(action.id) } };
    }
    case "place": {
      const { id, stage, next } = action;
      if (next?.id === id) return state;
      const columns = byStage((key) => state.columns[key].filter((other) => other !== id));
      // Placed by its neighbour and not by a number, so it's right when a filter hides some cards.
      const at = next ? columns[stage].indexOf(next.id) + (next.after ? 1 : 0) : columns[stage].length;
      columns[stage].splice(at, 0, id);
      return { ...state, columns };
    }
    case "drop": {
      const move = pendingMove(state);
      if (!move) return { ...state, dragging: null };
      const deal = state.deals[move.id];
      const deals = { ...state.deals, [move.id]: atStage(deal, move.stage) };
      return { ...state, deals, dragging: null, saving: state.saving + 1 };
    }
    case "cancel":
      return { ...state, dragging: null };
    case "saved":
      return { ...state, saving: state.saving - 1 };
  }
}

/** What the deal will look like at its new stage, until the server's answer replaces it. */
function atStage(deal: Deal, stage: Stage): Deal {
  if (deal.stage === stage) return deal;
  const { probability, open } = stageInfo(stage);
  return {
    ...deal,
    stage,
    probability,
    expected_revenue: (deal.value * probability) / 100,
    is_late: open && deal.is_late,
  };
}

function totalsOf(deals: Deal[]): Totals {
  return deals.reduce(
    (sum, deal) => ({
      count: sum.count + 1,
      value: sum.value + deal.value,
      expected: sum.expected + deal.expected_revenue,
    }),
    { count: 0, value: 0, expected: 0 },
  );
}

/** A column's own figures. They cover every deal at that stage, whatever the filter hides. */
export const columnTotals = (state: BoardState, stage: Stage): Totals =>
  totalsOf(Object.values(state.deals).filter((deal) => deal.stage === stage));

/** The board's figures: open deals only (decision 8). */
export const boardTotals = (state: BoardState): Totals =>
  totalsOf(Object.values(state.deals).filter((deal) => stageInfo(deal.stage).open));

export const lateCount = (state: BoardState): number =>
  Object.values(state.deals).filter((deal) => deal.is_late).length;

/** The ids to show in a column. The card being dragged always shows. */
export function visibleIds(state: BoardState, stage: Stage, filter: Filter, today: string): number[] {
  return state.columns[stage].filter((id) => {
    const deal = state.deals[id];
    if (filter === "all" || state.dragging?.id === id) return true;
    if (filter === "late") return deal.is_late;
    return stageInfo(deal.stage).open && deal.close_date?.slice(0, 7) === today.slice(0, 7);
  });
}
