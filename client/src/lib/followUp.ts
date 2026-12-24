import { useEffect, useState } from "react";

export type FollowUpState = "NONE" | "OVERDUE" | "TODAY" | "UPCOMING";

/** Current time, refreshed every 30 seconds so due reminders appear on time. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return now;
}

export function getFollowUpState(
  followUpAt: string | null,
  now: number,
): FollowUpState {
  if (!followUpAt) return "NONE";

  const date = new Date(followUpAt);
  if (date.getTime() <= now) return "OVERDUE";

  return date.toDateString() === new Date(now).toDateString()
    ? "TODAY"
    : "UPCOMING";
}

/** Overdue, or scheduled for later today. */
export function isFollowUpDue(followUpAt: string | null, now: number) {
  const state = getFollowUpState(followUpAt, now);
  return state === "OVERDUE" || state === "TODAY";
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

/** Formats a date for <input type="datetime-local">, in local time. */
export function toDateTimeInput(date: Date) {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function daysFromNowAtNine(days: number, now: number) {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(9, 0, 0, 0);
  return date;
}
