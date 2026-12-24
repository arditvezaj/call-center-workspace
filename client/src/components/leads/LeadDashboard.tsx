"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  checkDuplicate,
  createLead,
  createNote,
  deleteLead,
  getLead,
  getLeads,
  updateFollowUp,
  updateLead,
  updateLeadStatus,
} from "@/services/api";
import { downloadLeadsCsv } from "@/lib/exportLeads";
import { isFollowUpDue, useNow } from "@/lib/followUp";
import type {
  DuplicateLead,
  Lead,
  LeadFormValues,
  LeadStatus,
  NoteFormValues,
} from "@/types/lead";
import { ImportLeadsDialog } from "./ImportLeadsDialog";
import { LeadDetails } from "./LeadDetails";
import { LeadFilters, type LeadFilterState } from "./LeadFilters";
import { LeadForm } from "./LeadForm";
import { formatCurrency, LeadTable } from "./LeadTable";
import { PAGE_SIZES, Pagination } from "./Pagination";

const initialFilters: LeadFilterState = {
  search: "",
  status: "ALL",
  classification: "ALL",
  followUp: "ALL",
};

export function LeadDashboard() {
  const queryClient = useQueryClient();
  const [selectedLeadId, setSelectedLeadId] = useState<string | undefined>();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [duplicate, setDuplicate] = useState<DuplicateLead | null>(null);
  const [editDuplicate, setEditDuplicate] = useState<{
    leadId: string;
    duplicate: DuplicateLead;
  } | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [leadPendingDelete, setLeadPendingDelete] = useState<Lead | null>(null);
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const now = useNow();

  function selectLead(leadId: string | undefined) {
    setSelectedLeadId(leadId);
    // The edit form starts over, so its warning no longer applies.
    setEditDuplicate(null);
  }

  // Every action replaces the message left by the previous one.
  const feedback = (failureMessage: string) => ({
    onMutate: () => {
      setNotice(null);
      setActionError(null);
    },
    onError: (error: Error) =>
      setActionError(`${failureMessage} ${error.message}`),
  });

  const leadsQuery = useQuery({
    queryKey: ["leads"],
    queryFn: getLeads,
  });

  const selectedLeadQuery = useQuery({
    queryKey: ["lead", selectedLeadId],
    queryFn: () => getLead(selectedLeadId as string),
    enabled: Boolean(selectedLeadId),
  });

  const createLeadMutation = useMutation({
    // Resolves to the duplicate instead of creating a lead. Submitting again
    // while the warning is shown creates it anyway.
    mutationFn: async (values: LeadFormValues) => {
      const found = duplicate ? null : await checkDuplicate(values);
      return found
        ? { duplicate: found, lead: null }
        : { duplicate: null, lead: await createLead(values) };
    },
    ...feedback("Failed to save lead."),
    onSuccess: async ({ duplicate, lead }) => {
      setDuplicate(duplicate);
      if (!lead) return;

      selectLead(lead.id);
      setIsCreateOpen(false);
      setNotice("Lead created.");
      await queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.setQueryData(["lead", lead.id], lead);
    },
  });

  const updateLeadMutation = useMutation({
    // Resolves to the duplicate instead of saving, like creating a lead.
    mutationFn: async ({
      current,
      values,
    }: {
      current: Lead;
      values: LeadFormValues;
    }) => {
      const found =
        !editDuplicate && hasNewIdentity(current, values)
          ? await checkDuplicate(values, current.id)
          : null;
      return found
        ? { duplicate: found, lead: null }
        : { duplicate: null, lead: await updateLead(current.id, values) };
    },
    ...feedback("Failed to save lead."),
    onSuccess: async ({ duplicate, lead }, { current }) => {
      setEditDuplicate(duplicate && { leadId: current.id, duplicate });
      if (!lead) return;

      setNotice("Lead updated.");
      queryClient.setQueryData(["lead", lead.id], lead);
      await queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: LeadStatus) =>
      updateLeadStatus(selectedLeadId as string, status),
    ...feedback("Unable to update status."),
    onSuccess: async (lead) => {
      setNotice("Status updated.");
      queryClient.setQueryData(["lead", lead.id], lead);
      await queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
  });

  const updateFollowUpMutation = useMutation({
    mutationFn: (followUpAt: string | null) =>
      updateFollowUp(selectedLeadId as string, followUpAt),
    ...feedback("Unable to update follow-up."),
    onSuccess: async (lead) => {
      setNotice(lead.followUpAt ? "Follow-up scheduled." : "Follow-up cleared.");
      queryClient.setQueryData(["lead", lead.id], lead);
      await queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
  });

  const deleteLeadMutation = useMutation({
    mutationFn: deleteLead,
    ...feedback("Failed to delete lead."),
    onSuccess: async (lead) => {
      selectLead(undefined);
      setLeadPendingDelete(null);
      setNotice("Lead deleted.");
      queryClient.removeQueries({ queryKey: ["lead", lead.id] });
      await queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
  });

  const createNoteMutation = useMutation({
    mutationFn: (values: NoteFormValues) =>
      createNote({ leadId: selectedLeadId as string, ...values }),
    ...feedback("Failed to save note."),
    onSuccess: async (_, { outcome }) => {
      setNotice(outcome ? "Call logged." : "Note added.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["leads"] }),
        queryClient.invalidateQueries({ queryKey: ["lead", selectedLeadId] }),
      ]);
    },
  });

  const leads = useMemo(() => leadsQuery.data ?? [], [leadsQuery.data]);
  const filteredLeads = useMemo(
    () => filterLeads(leads, filters, now),
    [leads, filters, now],
  );
  const pageCount = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  // The list can shrink under the current page, e.g. after a delete.
  const currentPage = Math.min(page, pageCount);
  const pageLeads = filteredLeads.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const openLeads = leads.filter(
    (lead) => lead.status !== "WON" && lead.status !== "LOST",
  );
  const hotCount = openLeads.filter(
    (lead) => lead.classification === "HOT",
  ).length;
  const followUpsDue = leads.filter((lead) =>
    isFollowUpDue(lead.followUpAt, now),
  ).length;
  const pipelineValue = openLeads.reduce(
    (sum, lead) => sum + (lead.opportunityValue ?? 0),
    0,
  );
  const hasActiveFilters =
    filters.search.trim() !== "" ||
    filters.status !== "ALL" ||
    filters.classification !== "ALL" ||
    filters.followUp !== "ALL";
  const loadError = leadsQuery.error
    ? "Unable to load leads. Check that the API server is running."
    : null;
  const selectedLeadError = selectedLeadQuery.error
    ? "Unable to load lead details."
    : null;

  function changeFilters(nextFilters: LeadFilterState) {
    setFilters(nextFilters);
    setPage(1);
  }

  function exportLeads() {
    downloadLeadsCsv(filteredLeads);
    setActionError(null);
    setNotice(
      `Exported ${filteredLeads.length} ${filteredLeads.length === 1 ? "lead" : "leads"}.`,
    );
  }

  function openCreateDialog() {
    setActionError(null);
    setDuplicate(null);
    setIsCreateOpen(true);
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <div className="mx-auto grid w-full gap-6 px-4 py-6 md:px-6 lg:grid-cols-[1fr_420px]">
        <section className="grid content-start gap-5">
          <header className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 md:flex-row md:items-center">
            <div>
              <p className="text-sm font-semibold uppercase text-slate-500">
                Lead management
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-normal text-slate-950">
                Call Center Workspace
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage leads, prioritize opportunities, and track sales workflow.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIsImportOpen(true)}
                className="h-10 rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Import CSV
              </button>
              <button
                onClick={openCreateDialog}
                className="h-10 rounded-md bg-slate-950 px-4 text-sm font-semibold text-white"
              >
                Create Lead
              </button>
            </div>
          </header>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Total leads" value={String(leads.length)} />
            <Metric label="Hot leads" value={String(hotCount)} />
            <Metric label="Follow-ups due" value={String(followUpsDue)} />
            <Metric label="Open pipeline" value={formatCurrency(pipelineValue)} />
          </div>

          <section className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-950">
                  Lead queue
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Highest-scoring leads are shown first.
                </p>
              </div>
              <button
                type="button"
                onClick={exportLeads}
                disabled={filteredLeads.length === 0}
                className="h-10 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
              >
                Export CSV ({filteredLeads.length})
              </button>
            </div>
            <LeadFilters
              filters={filters}
              onChange={changeFilters}
              onClear={() => changeFilters(initialFilters)}
              hasActiveFilters={hasActiveFilters}
            />
            {notice ? (
              <div
                role="status"
                className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
              >
                {notice}
              </div>
            ) : null}
            {loadError ||
            (actionError && !isCreateOpen && !leadPendingDelete) ? (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {loadError ?? actionError}
              </div>
            ) : null}
            {leadsQuery.isLoading ? (
              <LeadListSkeleton />
            ) : filteredLeads.length === 0 && leads.length === 0 ? (
              <EmptyState
                title="No leads found"
                description="Create your first lead to start managing opportunities."
                actionLabel="Create Lead"
                onAction={openCreateDialog}
              />
            ) : filteredLeads.length === 0 ? (
              <EmptyState
                title="No matching leads found."
                description="Adjust your search or clear filters to return to the full queue."
                actionLabel="Clear filters"
                onAction={() => changeFilters(initialFilters)}
              />
            ) : (
              <>
                <LeadTable
                  leads={pageLeads}
                  now={now}
                  selectedLeadId={selectedLeadId}
                  onSelectLead={selectLead}
                />
                {filteredLeads.length > PAGE_SIZES[0] ? (
                  <Pagination
                    page={currentPage}
                    pageCount={pageCount}
                    pageSize={pageSize}
                    total={filteredLeads.length}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                      setPageSize(size);
                      setPage(1);
                    }}
                  />
                ) : null}
              </>
            )}
          </section>
        </section>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <LeadDetails
            lead={selectedLeadQuery.data}
            now={now}
            isLoading={selectedLeadQuery.isLoading}
            errorMessage={selectedLeadError}
            isUpdatingLead={updateLeadMutation.isPending}
            isUpdatingStatus={updateStatusMutation.isPending}
            isDeletingLead={deleteLeadMutation.isPending}
            isAddingNote={createNoteMutation.isPending}
            isUpdatingFollowUp={updateFollowUpMutation.isPending}
            onClose={() => selectLead(undefined)}
            duplicate={
              editDuplicate?.leadId === selectedLeadId
                ? (editDuplicate?.duplicate ?? null)
                : null
            }
            onUpdateLead={(values) => {
              const current = selectedLeadQuery.data;
              if (current) updateLeadMutation.mutate({ current, values });
            }}
            onEditLead={() => setEditDuplicate(null)}
            onViewDuplicate={selectLead}
            onUpdateStatus={(status) => updateStatusMutation.mutate(status)}
            onDeleteLead={setLeadPendingDelete}
            onAddNote={(values) => createNoteMutation.mutateAsync(values)}
            onUpdateFollowUp={(followUpAt) =>
              updateFollowUpMutation.mutate(followUpAt)
            }
          />
        </div>
      </div>

      {isCreateOpen ? (
        <div className="fixed inset-0 z-10 grid place-items-center bg-slate-950/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-lead-title"
            className="max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 shadow-xl"
          >
            <div className="mb-4">
              <h2
                id="create-lead-title"
                className="text-lg font-semibold text-slate-950"
              >
                Create lead
              </h2>
              <p className="text-sm text-slate-500">
                New leads are scored automatically after saving.
              </p>
            </div>
            {actionError ? (
              <p role="alert" className="mb-4 text-sm text-red-700">
                {actionError}
              </p>
            ) : null}
            <LeadForm
              mode="create"
              isSubmitting={createLeadMutation.isPending}
              duplicate={duplicate}
              onEdit={() => setDuplicate(null)}
              onViewDuplicate={(leadId) => {
                selectLead(leadId);
                setIsCreateOpen(false);
              }}
              onSubmit={(values) => createLeadMutation.mutate(values)}
              onCancel={() => setIsCreateOpen(false)}
            />
          </section>
        </div>
      ) : null}

      {isImportOpen ? (
        <ImportLeadsDialog onClose={() => setIsImportOpen(false)} />
      ) : null}

      {leadPendingDelete ? (
        <div className="fixed inset-0 z-20 grid place-items-center bg-slate-950/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-lead-title"
            aria-describedby="delete-lead-description"
            className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl"
          >
            <div className="grid gap-2">
              <h2
                id="delete-lead-title"
                className="text-lg font-semibold text-slate-950"
              >
                Delete lead
              </h2>
              <p
                id="delete-lead-description"
                className="text-sm text-slate-500"
              >
                Delete {leadPendingDelete.name}? This will remove the lead and
                its notes permanently.
              </p>
            </div>
            {actionError ? (
              <p role="alert" className="mt-4 text-sm text-red-700">
                {actionError}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setLeadPendingDelete(null)}
                disabled={deleteLeadMutation.isPending}
                className="h-10 rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => deleteLeadMutation.mutate(leadPendingDelete.id)}
                disabled={deleteLeadMutation.isPending}
                className="h-10 rounded-md bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-red-300"
              >
                {deleteLeadMutation.isPending ? "Deleting..." : "Delete lead"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}

/** Whether an edit changes the details used to detect duplicates. */
function hasNewIdentity(lead: Lead, values: LeadFormValues) {
  return (["name", "company", "email", "phone"] as const).some(
    (key) => (values[key]?.trim() ?? "") !== (lead[key] ?? ""),
  );
}

function filterLeads(leads: Lead[], filters: LeadFilterState, now: number) {
  const search = filters.search.trim().toLowerCase();

  return leads.filter((lead) => {
    const matchesSearch =
      !search ||
      [lead.name, lead.company, lead.email, lead.phone]
        .filter(Boolean)
        .some((value) => value?.toLowerCase().includes(search));
    const matchesStatus =
      filters.status === "ALL" || lead.status === filters.status;
    const matchesClassification =
      filters.classification === "ALL" ||
      lead.classification === filters.classification;

    const matchesFollowUp =
      filters.followUp === "ALL" ||
      (filters.followUp === "DUE" && isFollowUpDue(lead.followUpAt, now)) ||
      (filters.followUp === "SCHEDULED" && lead.followUpAt !== null) ||
      (filters.followUp === "NONE" && lead.followUpAt === null);

    return (
      matchesSearch && matchesStatus && matchesClassification && matchesFollowUp
    );
  });
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function LeadListSkeleton() {
  return (
    <div
      aria-label="Loading leads"
      className="grid gap-3 rounded-lg border border-slate-200 p-4"
    >
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
        Loading leads...
      </div>
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="grid gap-3 rounded-md border border-slate-100 p-3 md:grid-cols-[1fr_120px_120px_120px]"
        >
          <div className="h-4 w-48 rounded bg-slate-100" />
          <div className="h-4 rounded bg-slate-100" />
          <div className="h-4 rounded bg-slate-100" />
          <div className="h-4 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
      <h3 className="text-base font-semibold text-slate-950">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
        {description}
      </p>
      <button
        type="button"
        onClick={onAction}
        className="mt-4 h-10 rounded-md bg-slate-950 px-4 text-sm font-semibold text-white"
      >
        {actionLabel}
      </button>
    </div>
  );
}
