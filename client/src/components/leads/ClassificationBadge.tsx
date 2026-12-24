import type { LeadClassification } from "@/types/lead";

const classificationStyles: Record<LeadClassification, string> = {
  HOT: "border-red-200 bg-red-50 text-red-700",
  WARM: "border-yellow-200 bg-yellow-50 text-yellow-800",
  COLD: "border-sky-200 bg-sky-50 text-sky-700",
};

export function ClassificationBadge({
  classification,
}: {
  classification: LeadClassification;
}) {
  return (
    <span
      className={`inline-flex rounded-md border px-2 py-1 text-xs font-semibold ${classificationStyles[classification]}`}
    >
      {classification}
    </span>
  );
}
