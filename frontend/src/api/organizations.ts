import { useQuery } from "@tanstack/react-query";
import { api, useChange, type Organization, type OrganizationInput, type OrganizationPageData } from "./client";

export const useOrganizations = () =>
  useQuery({ queryKey: ["organizations"], queryFn: () => api<Organization[]>("GET", "/organizations") });

export const useOrganization = (id: number) =>
  useQuery({
    queryKey: ["organizations", id],
    queryFn: () => api<OrganizationPageData>("GET", `/organizations/${id}`),
  });

/** Adds an organization, or saves the one with this id. */
export const useSaveOrganization = (id?: number) =>
  useChange((input: OrganizationInput) =>
    id === undefined
      ? api<Organization>("POST", "/organizations", input)
      : api<Organization>("PUT", `/organizations/${id}`, input),
  );
