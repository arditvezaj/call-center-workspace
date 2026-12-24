import {
  LEAD_CLASSIFICATIONS,
  LEAD_STATUSES,
  type LeadClassification,
  type LeadStatus,
} from "@/types/lead";
import { formatStatus } from "./StatusBadge";

export type LeadFilterState = {
  search: string;
  status: LeadStatus | "ALL";
  classification: LeadClassification | "ALL";
  followUp: "ALL" | "DUE" | "SCHEDULED" | "NONE";
};

type LeadFiltersProps = {
  filters: LeadFilterState;
  onChange: (filters: LeadFilterState) => void;
  onClear: () => void;
  hasActiveFilters: boolean;
};

export function LeadFilters({
  filters,
  onChange,
  onClear,
  hasActiveFilters,
}: LeadFiltersProps) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_150px_150px_150px_auto] md:items-end">
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Search leads
        <input
          value={filters.search}
          onChange={(event) =>
            onChange({ ...filters, search: event.target.value })
          }
          placeholder="Search leads..."
          aria-label="Search leads by name, company, email, or phone"
          className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-900"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Status filter
        <select
          value={filters.status}
          onChange={(event) =>
            onChange({
              ...filters,
              status: event.target.value as LeadFilterState["status"],
            })
          }
          className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-900"
        >
          <option value="ALL">All statuses</option>
          {LEAD_STATUSES.map((status) => (
            <option key={status} value={status}>
              {formatStatus(status)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Classification filter
        <select
          value={filters.classification}
          onChange={(event) =>
            onChange({
              ...filters,
              classification: event.target
                .value as LeadFilterState["classification"],
            })
          }
          className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-900"
        >
          <option value="ALL">All classes</option>
          {LEAD_CLASSIFICATIONS.map((classification) => (
            <option key={classification} value={classification}>
              {classification}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
        Follow-up filter
        <select
          value={filters.followUp}
          onChange={(event) =>
            onChange({
              ...filters,
              followUp: event.target.value as LeadFilterState["followUp"],
            })
          }
          className="h-10 rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-900"
        >
          <option value="ALL">All leads</option>
          <option value="DUE">Due</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="NONE">Not scheduled</option>
        </select>
      </label>
      <button
        type="button"
        onClick={onClear}
        disabled={!hasActiveFilters}
        className="h-10 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
      >
        Clear filters
      </button>
    </div>
  );
}
