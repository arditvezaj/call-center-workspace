import { FormEvent, useState } from "react";
import {
  LEAD_STATUSES,
  type DuplicateLead,
  type Lead,
  type LeadFormValues,
} from "@/types/lead";
import { formatStatus } from "./StatusBadge";

type LeadFormProps = {
  lead?: Lead;
  mode: "create" | "edit";
  isSubmitting: boolean;
  /** Existing lead that the submitted values match. */
  duplicate?: DuplicateLead | null;
  onSubmit: (values: LeadFormValues) => void;
  onEdit?: () => void;
  onViewDuplicate?: (leadId: string) => void;
  onCancel?: () => void;
};

type LeadFormErrors = Partial<Record<keyof LeadFormValues, string>>;

const emptyValues: LeadFormValues = {
  name: "",
  company: "",
  email: "",
  phone: "",
  opportunityValue: undefined,
  status: "NEW",
};

export function LeadForm({
  lead,
  mode,
  isSubmitting,
  duplicate,
  onSubmit,
  onEdit,
  onViewDuplicate,
  onCancel,
}: LeadFormProps) {
  const [values, setValues] = useState<LeadFormValues>(() => {
    if (lead) {
      return {
        name: lead.name,
        company: lead.company ?? "",
        email: lead.email ?? "",
        phone: lead.phone ?? "",
        opportunityValue: lead.opportunityValue ?? undefined,
        status: lead.status,
      };
    }

    return emptyValues;
  });
  const [errors, setErrors] = useState<LeadFormErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateLeadForm(values);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit(values);
  }

  function updateField<Key extends keyof LeadFormValues>(
    key: Key,
    value: LeadFormValues[Key],
  ) {
    setValues({ ...values, [key]: value });
    onEdit?.();
    if (errors[key]) {
      setErrors({ ...errors, [key]: undefined });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          <span className="inline-flex items-center gap-1">
            Name <span className="text-red-700">*</span>
          </span>
          <input
            required
            disabled={isSubmitting}
            value={values.name}
            onChange={(event) => updateField("name", event.target.value)}
            aria-invalid={Boolean(errors.name)}
            className={inputClass(Boolean(errors.name))}
          />
          {errors.name ? (
            <span className="text-sm font-normal text-red-700">
              {errors.name}
            </span>
          ) : null}
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Company
          <input
            disabled={isSubmitting}
            value={values.company ?? ""}
            onChange={(event) => updateField("company", event.target.value)}
            className={inputClass()}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Email
          <input
            type="email"
            disabled={isSubmitting}
            value={values.email ?? ""}
            onChange={(event) => updateField("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            className={inputClass(Boolean(errors.email))}
          />
          {errors.email ? (
            <span className="text-sm font-normal text-red-700">
              {errors.email}
            </span>
          ) : null}
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Phone
          <input
            disabled={isSubmitting}
            value={values.phone ?? ""}
            onChange={(event) => updateField("phone", event.target.value)}
            className={inputClass()}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Opportunity value
          <input
            type="number"
            min="0"
            disabled={isSubmitting}
            value={values.opportunityValue ?? ""}
            onChange={(event) =>
              updateField(
                "opportunityValue",
                event.target.value
                  ? Number(event.target.value)
                  : undefined,
              )
            }
            aria-invalid={Boolean(errors.opportunityValue)}
            className={inputClass(Boolean(errors.opportunityValue))}
          />
          {errors.opportunityValue ? (
            <span className="text-sm font-normal text-red-700">
              {errors.opportunityValue}
            </span>
          ) : null}
        </label>
        {mode === "create" ? (
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Status
            <select
              disabled={isSubmitting}
              value={values.status ?? "NEW"}
              onChange={(event) =>
                updateField(
                  "status",
                  event.target.value as LeadFormValues["status"],
                )
              }
              className={inputClass()}
            >
              {LEAD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {formatStatus(status)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      {duplicate ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
        >
          <p>
            Possible duplicate: {duplicate.lead.name}
            {duplicate.lead.company ? ` (${duplicate.lead.company})` : ""} has
            the same {duplicate.match}.
          </p>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onViewDuplicate?.(duplicate.lead.id)}
            className="font-semibold underline disabled:cursor-not-allowed"
          >
            View existing lead
          </button>
        </div>
      ) : null}
      <div className="flex items-center justify-end gap-2">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="h-10 rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          disabled={isSubmitting}
          className="h-10 rounded-md bg-slate-950 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isSubmitting
            ? "Saving..."
            : mode === "edit"
              ? duplicate
                ? "Save anyway"
                : "Save changes"
              : duplicate
                ? "Create anyway"
                : "Create lead"}
        </button>
      </div>
    </form>
  );
}

function validateLeadForm(values: LeadFormValues): LeadFormErrors {
  const errors: LeadFormErrors = {};

  if (!values.name.trim()) {
    errors.name = "Name is required.";
  }

  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Please enter a valid email.";
  }

  if (
    values.opportunityValue != null &&
    (Number.isNaN(values.opportunityValue) || values.opportunityValue < 0)
  ) {
    errors.opportunityValue = "Opportunity value must be zero or more.";
  }

  return errors;
}

function inputClass(hasError = false) {
  return `h-10 rounded-md border bg-white px-3 text-sm outline-none focus:border-slate-900 disabled:bg-slate-100 disabled:text-slate-500 ${
    hasError ? "border-red-300" : "border-slate-300"
  }`;
}
