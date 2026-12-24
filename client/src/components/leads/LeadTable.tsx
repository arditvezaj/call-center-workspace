import type { Lead } from "@/types/lead";
import { ClassificationBadge } from "./ClassificationBadge";
import { FollowUpBadge } from "./FollowUpBadge";
import { ScoreBadge } from "./ScoreBadge";
import { StatusBadge } from "./StatusBadge";

type LeadTableProps = {
  leads: Lead[];
  now: number;
  selectedLeadId?: string;
  onSelectLead: (leadId: string) => void;
};

export function LeadTable({
  leads,
  now,
  selectedLeadId,
  onSelectLead,
}: LeadTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Lead</th>
              <th className="px-4 py-3 font-semibold">Contact</th>
              <th className="px-4 py-3 font-semibold">Score</th>
              <th className="px-4 py-3 font-semibold">Class</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Next action</th>
              <th className="px-4 py-3 font-semibold">Value</th>
              <th className="px-4 py-3 font-semibold">Last contact</th>
              <th className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leads.map((lead) => (
              <tr
                key={lead.id}
                className={
                  lead.id === selectedLeadId ? "bg-slate-50" : "bg-white"
                }
              >
                <td className="px-4 py-4">
                  <div className="font-semibold text-slate-950">{lead.name}</div>
                  <div className="text-sm text-slate-500">
                    {lead.company || "No company"}
                  </div>
                </td>
                <td className="px-4 py-4 text-slate-600">
                  <div>{lead.email || "No email"}</div>
                  <div>{lead.phone || "No phone"}</div>
                </td>
                <td className="px-4 py-4">
                  <ScoreBadge score={lead.score} />
                </td>
                <td className="px-4 py-4">
                  <ClassificationBadge classification={lead.classification} />
                </td>
                <td className="px-4 py-4">
                  <StatusBadge status={lead.status} />
                </td>
                <td className="px-4 py-4 text-sm font-medium text-slate-700">
                  <div className="grid justify-items-start gap-1">
                    {lead.recommendedAction}
                    <FollowUpBadge followUpAt={lead.followUpAt} now={now} />
                  </div>
                </td>
                <td className="px-4 py-4 text-slate-700">
                  {formatCurrency(lead.opportunityValue)}
                </td>
                <td className="px-4 py-4 text-slate-600">
                  {formatDate(lead.lastContactAt)}
                </td>
                <td className="px-4 py-4">
                  <button
                    type="button"
                    onClick={() => onSelectLead(lead.id)}
                    aria-label={`View ${lead.name}`}
                    className="h-9 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid divide-y divide-slate-100 lg:hidden">
        {leads.map((lead) => (
          <button
            key={lead.id}
            onClick={() => onSelectLead(lead.id)}
            className={`grid gap-3 p-4 text-left ${
              lead.id === selectedLeadId ? "bg-slate-50" : "bg-white"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold text-slate-950">{lead.name}</div>
                <div className="text-sm text-slate-500">
                  {lead.company || "No company"}
                </div>
              </div>
              <ScoreBadge score={lead.score} />
            </div>
            <div className="flex flex-wrap gap-2">
              <ClassificationBadge classification={lead.classification} />
              <StatusBadge status={lead.status} />
              <FollowUpBadge followUpAt={lead.followUpAt} now={now} />
            </div>
            <div className="grid gap-1 text-sm text-slate-600">
              <span className="font-medium text-slate-700">
                {lead.recommendedAction}
              </span>
              <span>{lead.email || "No email"}</span>
              <span>{lead.phone || "No phone"}</span>
              <span>Last contact: {formatDate(lead.lastContactAt)}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function formatDate(value: string | null) {
  if (!value) {
    return "Never";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function formatCurrency(value: number | null) {
  if (value == null) {
    return "-";
  }

  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}
