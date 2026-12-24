import { FormEvent, useState } from "react";
import { CALL_OUTCOME_LABELS } from "@/lib/callOutcome";
import {
  CALL_OUTCOMES,
  type CallOutcome,
  type NoteFormValues,
} from "@/types/lead";

type AddNoteFormProps = {
  isSubmitting: boolean;
  onSubmit: (values: NoteFormValues) => Promise<unknown>;
};

export function AddNoteForm({ isSubmitting, onSubmit }: AddNoteFormProps) {
  const [content, setContent] = useState("");
  const [outcome, setOutcome] = useState<CallOutcome | "">("");
  const canSubmit = Boolean(outcome || content.trim());
  const submitLabel = outcome ? "Log call" : "Add note";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    try {
      await onSubmit({
        content: content.trim(),
        ...(outcome ? { outcome } : {}),
      });
      setContent("");
      setOutcome("");
    } catch {
      // The dashboard shows the error; keep the input so it can be retried.
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-2">
      <label className="grid gap-1 text-sm font-medium text-slate-700">
        Call outcome
        <select
          value={outcome}
          disabled={isSubmitting}
          onChange={(event) =>
            setOutcome(event.target.value as CallOutcome | "")
          }
          className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
        >
          <option value="">Not a call (note only)</option>
          {CALL_OUTCOMES.map((value) => (
            <option key={value} value={value}>
              {CALL_OUTCOME_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm font-medium text-slate-700">
        {outcome ? "Call notes (optional)" : "Note"}
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={3}
          disabled={isSubmitting}
          placeholder="Add details from the conversation"
          className="resize-none rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
      </label>
      <button
        type="submit"
        disabled={isSubmitting || !canSubmit}
        className="h-10 justify-self-end rounded-md bg-slate-950 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {isSubmitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
