import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router";
import { ApiError } from "./api/client";
import styles from "./App.module.css";
import { Rail } from "./components/Rail";
import { ToastProvider } from "./components/Toast";
import { AppRoutes } from "./routes";

// The API is on this computer, so losing the network must not pause anything.
const networkMode = "always";

const queryClient = new QueryClient({
  defaultOptions: {
    mutations: { networkMode },
    queries: {
      networkMode,
      // Asking again won't change a "not found". Anything else gets one more try.
      retry: (count, error) => count < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <div className={styles.frame}>
            <Rail />
            <main className={styles.main}>
              <AppRoutes />
            </main>
          </div>
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}
