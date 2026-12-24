import { FormEvent, useState } from "react";

type AddNoteFormProps = {
  isSubmitting: boolean;
  onSubmit: (content: string) => Promise<unknown>;
};

export function AddNoteForm({ isSubmitting, onSubmit }: AddNoteFormProps) {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = content.trim();

    if (!trimmed) {
      setError("Note content is required.");
      return;
    }

    setError(null);
    try {
      await onSubmit(trimmed);
      setContent("");
    } catch {
      // The dashboard shows the error; keep the text so it can be retried.
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-2">
      <label className="grid gap-1 text-sm font-medium text-slate-700">
        Add note
        <textarea
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            if (error) setError(null);
          }}
          rows={3}
          disabled={isSubmitting}
          placeholder="Log a call outcome or follow-up detail"
          aria-invalid={Boolean(error)}
          className="resize-none rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
        />
      </label>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <button
        type="submit"
        disabled={isSubmitting || !content.trim()}
        className="h-10 justify-self-end rounded-md bg-slate-950 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {isSubmitting ? "Adding..." : "Add note"}
      </button>
    </form>
  );
}
