import { useQuery } from "@tanstack/react-query";
import { api, useChange, type Activity, type BoardColumn, type Deal, type DealInput, type Stage } from "./client";

/** Every deal, in board order. */
export const useDeals = () => useQuery({ queryKey: ["deals"], queryFn: () => api<Deal[]>("GET", "/deals") });

export const useDeal = (id: number) =>
  useQuery({ queryKey: ["deals", id], queryFn: () => api<Deal>("GET", `/deals/${id}`) });

export const useDealTimeline = (id: number) =>
  useQuery({
    queryKey: ["deals", id, "timeline"],
    queryFn: () => api<Activity[]>("GET", `/deals/${id}/timeline`),
  });

/** Adds a deal, or saves the one with this id. */
export const useSaveDeal = (id?: number) =>
  useChange((input: DealInput) =>
    id === undefined ? api<Deal>("POST", "/deals", input) : api<Deal>("PUT", `/deals/${id}`, input),
  );

export const moveDeal = (id: number, stage: Stage, index: number) =>
  api<BoardColumn[]>("PATCH", `/deals/${id}/move`, { stage, index });
