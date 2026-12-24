"use client";

import { CALL_OUTCOME_LABELS, getLastCallOutcome } from "@/lib/callOutcome";
import {
  LEAD_STATUSES,
  type DuplicateLead,
  type Lead,
  type LeadFormValues,
  type LeadStatus,
  type NoteFormValues,
} from "@/types/lead";
import { AddNoteForm } from "./AddNoteForm";
import { ClassificationBadge } from "./ClassificationBadge";
import { FollowUpForm } from "./FollowUpForm";
import { LeadForm } from "./LeadForm";
import { formatCurrency, formatDate } from "./LeadTable";
import { ScoreBadge } from "./ScoreBadge";
import { formatStatus, StatusBadge } from "./StatusBadge";

type LeadDetailsProps = {
  lead?: Lead;
  now: number;
  isLoading: boolean;
  errorMessage?: string | null;
  isUpdatingLead: boolean;
  isUpdatingStatus: boolean;
  isDeletingLead: boolean;
  isAddingNote: boolean;
  isUpdatingFollowUp: boolean;
  duplicate: DuplicateLead | null;
  onClose: () => void;
  onUpdateLead: (values: LeadFormValues) => void;
  onEditLead: () => void;
  onViewDuplicate: (leadId: string) => void;
  onUpdateStatus: (status: LeadStatus) => void;
  onDeleteLead: (lead: Lead) => void;
  onAddNote: (values: NoteFormValues) => Promise<unknown>;
  onUpdateFollowUp: (followUpAt: string | null) => void;
};

export function LeadDetails({
  lead,
  now,
  isLoading,
  errorMessage,
  isUpdatingLead,
  isUpdatingStatus,
  isDeletingLead,
  isAddingNote,
  isUpdatingFollowUp,
  duplicate,
  onClose,
  onUpdateLead,
  onEditLead,
  onViewDuplicate,
  onUpdateStatus,
  onDeleteLead,
  onAddNote,
  onUpdateFollowUp,
}: LeadDetailsProps) {
  if (!lead && !isLoading) {
    return (
      <aside className="rounded-lg border border-slate-200 bg-white p-6">
        {errorMessage ? (
          <div role="alert" className="text-sm text-red-700">
            {errorMessage}
          </div>
        ) : (
          <div className="grid gap-2 text-sm">
            <h2 className="text-base font-semibold text-slate-950">
              Select a lead
            </h2>
            <p className="text-slate-500">
              Open a lead to review contact details, update workflow status, and
              log call notes.
            </p>
          </div>
        )}
      </aside>
    );
  }

  return (
    <aside className="rounded-lg border border-slate-200 bg-white">
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5">
        <div>
          <p className="text-xs font-semibold uppercase text-slate-500">
            Lead details
          </p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            {lead?.name ?? "Loading..."}
          </h2>
          <p className="text-sm text-slate-500">{lead?.company ?? ""}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {lead ? (
            <button
              onClick={() => onDeleteLead(lead)}
              type="button"
              disabled={isDeletingLead}
              className="h-9 rounded-md border border-red-300 px-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-red-200 disabled:text-red-300"
            >
              {isDeletingLead ? "Deleting..." : "Delete"}
            </button>
          ) : null}
          <button
            onClick={onClose}
            type="button"
            aria-label="Close lead details"
            className="h-9 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>

      {isLoading || !lead ? (
        <div className="grid gap-4 p-5" aria-label="Loading lead details">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
            Loading lead details...
          </div>
          <div className="h-16 rounded-md bg-slate-100" />
          <div className="h-28 rounded-md bg-slate-100" />
          <div className="h-36 rounded-md bg-slate-100" />
        </div>
      ) : (
        <div className="grid gap-6 p-5">
          <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Score
                </p>
                <ScoreBadge score={lead.score} size="lg" />
              </div>
              <div className="flex flex-wrap gap-2">
                <ClassificationBadge classification={lead.classification} />
                <StatusBadge status={lead.status} />
              </div>
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-3">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Recommended action
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-950">
                {lead.recommendedAction}
              </p>
            </div>
          </div>

          <div className="grid gap-2 text-sm">
            <DetailRow label="Email" value={lead.email || "No email"} />
            <DetailRow label="Phone" value={lead.phone || "No phone"} />
            <DetailRow
              label="Opportunity"
              value={formatCurrency(lead.opportunityValue)}
            />
            <DetailRow
              label="Last contact"
              value={formatDate(lead.lastContactAt)}
            />
            <DetailRow
              label="Last call"
              value={getLastCallOutcome(lead.notes) ?? "No calls logged"}
            />
          </div>

          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Workflow status
            <select
              value={lead.status}
              disabled={isUpdatingStatus || isDeletingLead}
              onChange={(event) =>
                onUpdateStatus(event.target.value as LeadStatus)
              }
              className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100"
            >
              {LEAD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {formatStatus(status)}
                </option>
              ))}
            </select>
            {isUpdatingStatus ? (
              <span className="text-xs font-normal text-slate-500">
                Updating status...
              </span>
            ) : null}
          </label>

          <section className="grid gap-3">
            <h3 className="text-sm font-semibold text-slate-950">Follow-up</h3>
            <FollowUpForm
              key={`${lead.id}-${lead.followUpAt}`}
              lead={lead}
              now={now}
              isSubmitting={isUpdatingFollowUp || isDeletingLead}
              onSubmit={onUpdateFollowUp}
            />
          </section>

          <section className="grid gap-3">
            <h3 className="text-sm font-semibold text-slate-950">Edit lead</h3>
            <LeadForm
              key={lead.id}
              mode="edit"
              lead={lead}
              isSubmitting={isUpdatingLead || isDeletingLead}
              duplicate={duplicate}
              onSubmit={onUpdateLead}
              onEdit={onEditLead}
              onViewDuplicate={onViewDuplicate}
            />
          </section>

          <section className="grid gap-3">
            <h3 className="text-sm font-semibold text-slate-950">
              Calls and notes
            </h3>
            <AddNoteForm
              key={lead.id}
              isSubmitting={isAddingNote || isDeletingLead}
              onSubmit={onAddNote}
            />
            <div className="grid gap-2">
              {lead.notes.length === 0 ? (
                <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-3">
                  <p className="text-sm font-medium text-slate-700">
                    No calls or notes yet
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Log the first call or add a note.
                  </p>
                </div>
              ) : (
                lead.notes.map((note) => (
                  <article
                    key={note.id}
                    className="rounded-md border border-slate-200 p-3"
                  >
                    {note.outcome ? (
                      <p className="text-sm font-semibold text-slate-950">
                        Call: {CALL_OUTCOME_LABELS[note.outcome]}
                      </p>
                    ) : null}
                    {note.content ? (
                      <p className="text-sm text-slate-800">{note.content}</p>
                    ) : null}
                    <p className="mt-2 text-xs text-slate-500">
                      {formatDate(note.createdAt)}
                    </p>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </aside>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 py-2 last:border-b-0">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-800">{value}</span>
    </div>
  );
}
