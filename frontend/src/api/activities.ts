import { api, useChange, type Activity, type ActivityInput } from "./client";

/** Logs an activity, or saves the one with this id. */
export const useSaveActivity = (id?: number) =>
  useChange((input: ActivityInput) =>
    id === undefined
      ? api<Activity>("POST", "/activities", input)
      : api<Activity>("PUT", `/activities/${id}`, input),
  );

export const useMarkDone = () =>
  useChange(({ id, done }: { id: number; done: boolean }) =>
    api<Activity>("PATCH", `/activities/${id}/done`, { done }),
  );
