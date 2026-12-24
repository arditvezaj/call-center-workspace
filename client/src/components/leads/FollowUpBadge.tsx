import {
  formatDateTime,
  getFollowUpState,
  type FollowUpState,
} from "@/lib/followUp";

const styles: Record<Exclude<FollowUpState, "NONE">, string> = {
  OVERDUE: "border-red-200 bg-red-50 text-red-700",
  TODAY: "border-amber-200 bg-amber-50 text-amber-800",
  UPCOMING: "border-slate-200 bg-white text-slate-700",
};

const labels: Record<Exclude<FollowUpState, "NONE">, string> = {
  OVERDUE: "Overdue",
  TODAY: "Today",
  UPCOMING: "Follow-up",
};

export function FollowUpBadge({
  followUpAt,
  now,
}: {
  followUpAt: string | null;
  now: number;
}) {
  const state = getFollowUpState(followUpAt, now);

  if (!followUpAt || state === "NONE") return null;

  return (
    <span
      className={`inline-flex rounded-md border px-2 py-1 text-xs font-medium ${styles[state]}`}
    >
      {labels[state]}: {formatDateTime(followUpAt)}
    </span>
  );
}
