import type { CallOutcome, Note } from "@/types/lead";

export const CALL_OUTCOME_LABELS: Record<CallOutcome, string> = {
  CONNECTED: "Connected",
  CALLBACK_REQUESTED: "Callback requested",
  NOT_INTERESTED: "Not interested",
  VOICEMAIL: "Left voicemail",
  NO_ANSWER: "No answer",
  WRONG_NUMBER: "Wrong number",
};

/** Outcome of the most recent call; notes are ordered newest first. */
export function getLastCallOutcome(notes: Note[]) {
  const outcome = notes.find((note) => note.outcome)?.outcome;
  return outcome ? CALL_OUTCOME_LABELS[outcome] : null;
}
