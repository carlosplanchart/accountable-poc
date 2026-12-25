import { createLucideIcon } from "lucide-react";

// Icons from the chosen mockup (docs/mockups/mockup-data.js) that lucide has no match for.

export const OrganizationsIcon = createLucideIcon("organizations", [
  ["path", { d: "M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1", key: "building" }],
]);

export const PipelineIcon = createLucideIcon("pipeline", [
  ["rect", { x: "3", y: "3", width: "5", height: "18", rx: "1.5", key: "first" }],
  ["rect", { x: "10", y: "3", width: "5", height: "12", rx: "1.5", key: "second" }],
  ["rect", { x: "17", y: "3", width: "4", height: "8", rx: "1.5", key: "third" }],
]);

export const NoteIcon = createLucideIcon("note", [
  ["path", { d: "M4 4h16v12l-4 4H4z", key: "page" }],
  ["path", { d: "M8 9h8M8 13h5", key: "lines" }],
]);
