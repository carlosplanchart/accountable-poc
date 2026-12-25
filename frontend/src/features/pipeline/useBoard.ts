import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useReducer } from "react";
import type { BoardColumn, Deal, Stage } from "../../api/client";
import { moveDeal, useDeals } from "../../api/deals";
import { useToast } from "../../components/Toast";
import { boardOf, boardReducer, pendingMove, type BoardAction } from "./boardState";

type Move = { id: number; stage: Stage; index: number };

/** The board's state: it moves cards at once, saves them, and puts them back if that fails. */
export function useBoard() {
  const client = useQueryClient();
  const toast = useToast();
  const { data, error } = useDeals();
  const [state, dispatch] = useReducer(boardReducer, data ?? [], boardOf);

  // Runs again when a drag or a save ends, because the board ignores the server's list during those.
  // After a failed move the list is still the old one, which puts the card back.
  useEffect(() => {
    if (data) dispatch({ type: "load", deals: data });
  }, [data, state.dragging, state.saving]);

  const move = useMutation({
    mutationFn: ({ id, stage, index }: Move) => moveDeal(id, stage, index),
    scope: { id: "board" }, // one at a time, in order
    // A list that was asked for before this move would show the card in its old place.
    onMutate: () => client.cancelQueries({ queryKey: ["deals"], exact: true }),
    onSuccess: (columns) => {
      client.setQueryData<Deal[]>(["deals"], (deals) => deals && withColumns(deals, columns));
    },
    onError: (problem) => toast(`The deal wasn't moved. ${problem.message}`, { bad: true }),
    onSettled: () => {
      dispatch({ type: "saved" });
      client.invalidateQueries();
    },
  });

  /** Drops the dragged card, beside another one if `last` says so. */
  function drop(last?: BoardAction & { type: "place" }) {
    const change = pendingMove(last ? boardReducer(state, last) : state);
    if (last) dispatch(last);
    dispatch({ type: "drop" });
    if (change) move.mutate(change);
  }

  return { state, dispatch, drop, loaded: data !== undefined, error };
}

/** The list with the changed columns replaced by the server's, still in board order. */
function withColumns(deals: Deal[], columns: BoardColumn[]): Deal[] {
  const moved = columns.flatMap((column) => column.deals);
  const ids = new Set(moved.map((deal) => deal.id));
  return [...deals.filter((deal) => !ids.has(deal.id)), ...moved];
}
