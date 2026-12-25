import { useQuery } from "@tanstack/react-query";
import { api, type DashboardData } from "./client";

/** Read again every time the dashboard is opened, so it always matches the data (R-DASH-7). */
export const useDashboard = () =>
  useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<DashboardData>("GET", "/dashboard"),
    refetchOnMount: "always",
  });
