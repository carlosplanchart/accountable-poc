import type { Activity, Contact, Deal, Organization } from "../api/client";

/** Records as the API sends them. Pass only the fields that a test is about. */
export const makeOrganization = (fields: Partial<Organization> = {}): Organization => ({
  id: 1,
  name: "Acme",
  website: "acme.example",
  industry: "Retail",
  notes: null,
  contact_count: 1,
  open_deal_count: 1,
  open_value: 48000,
  ...fields,
});

export const makeContact = (fields: Partial<Contact> = {}): Contact => ({
  id: 10,
  name: "Jane Smith",
  email: "jane@acme.example",
  phone: null,
  job_title: "Buyer",
  organization_id: 1,
  organization_name: "Acme",
  status: "lead",
  ...fields,
});

export const makeDeal = (fields: Partial<Deal> = {}): Deal => ({
  id: 5,
  name: "Renewal",
  organization_id: 1,
  organization_name: "Acme",
  main_contact_id: 10,
  main_contact_name: "Jane Smith",
  stage: "proposal",
  value: 48000,
  probability: 50,
  close_date: null,
  position: 0,
  expected_revenue: 24000,
  is_late: false,
  ...fields,
});

export const makeActivity = (fields: Partial<Activity> = {}): Activity => ({
  id: 100,
  type: "note",
  contact_id: 10,
  contact_name: "Jane Smith",
  deal_id: null,
  deal_name: null,
  description: "Asked for a quote",
  occurred_at: "2026-12-01T10:00:00",
  follow_up_date: null,
  follow_up_done: false,
  follow_up_state: null,
  ...fields,
});
