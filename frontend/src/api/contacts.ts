import { useQuery } from "@tanstack/react-query";
import { api, useChange, type Activity, type Contact, type ContactInput, type ContactPageData } from "./client";

export const useContacts = () =>
  useQuery({ queryKey: ["contacts"], queryFn: () => api<Contact[]>("GET", "/contacts") });

export const useContact = (id: number) =>
  useQuery({ queryKey: ["contacts", id], queryFn: () => api<ContactPageData>("GET", `/contacts/${id}`) });

export const useContactTimeline = (id: number) =>
  useQuery({
    queryKey: ["contacts", id, "timeline"],
    queryFn: () => api<Activity[]>("GET", `/contacts/${id}/timeline`),
  });

/** Adds a contact, or saves the one with this id. */
export const useSaveContact = (id?: number) =>
  useChange((input: ContactInput) =>
    id === undefined
      ? api<Contact>("POST", "/contacts", input)
      : api<Contact>("PUT", `/contacts/${id}`, input),
  );
