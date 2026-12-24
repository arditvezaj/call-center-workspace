import type { LeadStatus } from "@/types/lead";

const statusLabels: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  FOLLOW_UP: "Follow-up",
  QUALIFIED: "Qualified",
  WON: "Won",
  LOST: "Lost",
};

const statusStyles: Record<LeadStatus, string> = {
  NEW: "border-slate-200 bg-white text-slate-700",
  CONTACTED: "border-blue-200 bg-blue-50 text-blue-700",
  FOLLOW_UP: "border-violet-200 bg-violet-50 text-violet-700",
  QUALIFIED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  WON: "border-green-200 bg-green-50 text-green-700",
  LOST: "border-zinc-200 bg-zinc-100 text-zinc-600",
};

export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span
      className={`inline-flex rounded-md border px-2 py-1 text-xs font-medium ${statusStyles[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}

export function formatStatus(status: LeadStatus) {
  return statusLabels[status];
}
