import { FormEvent, useState } from "react";
import {
  daysFromNowAtNine,
  getFollowUpState,
  toDateTimeInput,
} from "@/lib/followUp";
import type { Lead } from "@/types/lead";
import { FollowUpBadge } from "./FollowUpBadge";

const presets = [
  { label: "Tomorrow", days: 1 },
  { label: "In 3 days", days: 3 },
  { label: "Next week", days: 7 },
];

type FollowUpFormProps = {
  lead: Lead;
  now: number;
  isSubmitting: boolean;
  onSubmit: (followUpAt: string | null) => void;
};

export function FollowUpForm({
  lead,
  now,
  isSubmitting,
  onSubmit,
}: FollowUpFormProps) {
  const [value, setValue] = useState(() =>
    lead.followUpAt ? toDateTimeInput(new Date(lead.followUpAt)) : "",
  );

  if (lead.status === "WON" || lead.status === "LOST") {
    return (
      <p className="text-sm text-slate-500">
        This lead is closed, so no follow-up is needed.
      </p>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (value) onSubmit(new Date(value).toISOString());
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      {lead.followUpAt ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FollowUpBadge followUpAt={lead.followUpAt} now={now} />
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onSubmit(null)}
            className="h-9 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            {getFollowUpState(lead.followUpAt, now) === "OVERDUE"
              ? "Mark done"
              : "Clear reminder"}
          </button>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {presets.map(({ label, days }) => (
          <button
            key={days}
            type="button"
            disabled={isSubmitting}
            onClick={() => onSubmit(daysFromNowAtNine(days, now).toISOString())}
            className="h-9 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid flex-1 gap-1 text-sm font-medium text-slate-700">
          Date and time
          <input
            type="datetime-local"
            value={value}
            min={toDateTimeInput(new Date(now))}
            disabled={isSubmitting}
            onChange={(event) => setValue(event.target.value)}
            className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
          />
        </label>
        <button
          type="submit"
          disabled={isSubmitting || !value}
          className="h-10 rounded-md bg-slate-950 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isSubmitting ? "Saving..." : "Schedule"}
        </button>
      </div>
    </form>
  );
}
