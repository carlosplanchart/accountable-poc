import { useMutation, useQueryClient } from "@tanstack/react-query";
import { todayIso } from "../lib/dates";
import type { components } from "./schema";

type Schemas = components["schemas"];
export type Activity = Schemas["ActivityOut"];
export type ActivityInput = Schemas["ActivityIn"];
export type BoardColumn = Schemas["BoardColumn"];
export type Contact = Schemas["ContactOut"];
export type ContactInput = Schemas["ContactIn"];
export type ContactPageData = Schemas["ContactPage"];
export type DashboardData = Schemas["Dashboard"];
export type Deal = Schemas["DealOut"];
export type DealInput = Schemas["DealIn"];
export type Organization = Schemas["OrganizationOut"];
export type OrganizationInput = Schemas["OrganizationIn"];
export type OrganizationPageData = Schemas["OrganizationPage"];
export type Stage = Deal["stage"];
export type ContactStatus = Contact["status"];
export type RecordKind = "organizations" | "contacts" | "deals" | "activities";

/** A failed request. For a 422, `fields` has a message for each field that was refused. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

type Problem = { loc: (string | number)[]; msg: string };

function toError(status: number, detail: string | Problem[] | undefined): ApiError {
  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {};
    for (const { loc, msg } of detail) {
      fields[String(loc.at(-1))] ??= msg.replace(/^Value error, /, "");
    }
    return new ApiError("Check the fields marked below.", status, fields);
  }
  return new ApiError(detail ?? "Something went wrong. Try again.", status);
}

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  let answer: Response;
  try {
    answer = await fetch(`/api${path}?today=${todayIso()}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Accountable can't be reached. Check that it's still running.", 0);
  }
  if (answer.status === 204) return undefined as T;
  const data = await answer.json().catch(() => undefined);
  if (!answer.ok) throw toError(answer.status, data?.detail);
  return data as T;
}

/**
 * A change to the data. Everything on screen is then read again, because one
 * change can show up in many places (counts, timelines, totals).
 */
export function useChange<In, Out>(run: (input: In) => Promise<Out>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: run, onSuccess: () => client.invalidateQueries() });
}

export function useDelete(kind: RecordKind) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api<void>("DELETE", `/${kind}/${id}`),
    // The record itself is gone, so its own page must not be read again.
    onSuccess: (_, id) =>
      client.invalidateQueries({
        predicate: ({ queryKey }) => !(queryKey[0] === kind && queryKey[1] === id),
      }),
  });
}
