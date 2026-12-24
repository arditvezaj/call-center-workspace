import { getLastCallOutcome } from "@/lib/callOutcome";
import type { Lead } from "@/types/lead";

const COLUMNS: [header: string, value: (lead: Lead) => string | number | null][] =
  [
    ["Name", (lead) => lead.name],
    ["Company", (lead) => lead.company],
    ["Email", (lead) => lead.email],
    ["Phone", (lead) => lead.phone],
    ["Status", (lead) => lead.status],
    ["Score", (lead) => lead.score],
    ["Classification", (lead) => lead.classification],
    ["Opportunity value", (lead) => lead.opportunityValue],
    ["Next action", (lead) => lead.recommendedAction],
    ["Last contact", (lead) => lead.lastContactAt],
    ["Follow-up", (lead) => lead.followUpAt],
    ["Created", (lead) => lead.createdAt],
    ["Last call outcome", (lead) => getLastCallOutcome(lead.notes)],
    [
      "Latest note",
      (lead) => lead.notes.find((note) => note.content)?.content ?? null,
    ],
  ];

const PHONE_NUMBER = /^\+[\d\s().-]+$/;

function toCell(value: string | number | null) {
  if (value === null) return "";
  if (typeof value === "number") return String(value);

  // Spreadsheets run cells starting with these characters as formulas, so
  // prefix them to keep them as text. Plain phone numbers are left intact.
  const text =
    /^\s*[=+\-@]/.test(value) && !PHONE_NUMBER.test(value)
      ? `'${value}`
      : value;

  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function leadsToCsv(leads: Lead[]) {
  return [
    COLUMNS.map(([header]) => header),
    ...leads.map((lead) => COLUMNS.map(([, value]) => toCell(value(lead)))),
  ]
    .map((row) => row.join(","))
    .join("\r\n");
}

export function downloadLeadsCsv(leads: Lead[]) {
  // The byte order mark makes Excel read the file as UTF-8.
  const blob = new Blob(["\uFEFF", leadsToCsv(leads)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `leads-${new Date().toLocaleDateString("en-CA")}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
