import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { vi } from "vitest";
import { ToastProvider } from "../components/Toast";

export function renderApp(ui: ReactNode, path = "/") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

export type Sent = { method: string; path: string; body: unknown };

/** Answers requests from a list of paths, and records what was sent. */
export function mockApi(answers: Record<string, unknown>): Sent[] {
  const sent: Sent[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const path = url.split("?")[0].replace("/api", "");
    if (init.method !== "GET") {
      sent.push({ method: init.method!, path, body: init.body ? JSON.parse(String(init.body)) : undefined });
    }
    const answer = answers[path];
    return answer === undefined
      ? new Response(JSON.stringify({ detail: `No answer for ${path}` }), { status: 404 })
      : new Response(JSON.stringify(answer), { status: 200 });
  });
  return sent;
}
