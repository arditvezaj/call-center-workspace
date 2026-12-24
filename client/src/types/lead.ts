export type LeadStatus =
  | "NEW"
  | "CONTACTED"
  | "FOLLOW_UP"
  | "QUALIFIED"
  | "WON"
  | "LOST";

export type LeadClassification = "HOT" | "WARM" | "COLD";

export type Note = {
  id: string;
  leadId: string;
  content: string;
  createdAt: string;
};

export type Lead = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  status: LeadStatus;
  score: number;
  classification: LeadClassification;
  opportunityValue: number | null;
  lastContactAt: string | null;
  followUpAt: string | null;
  createdAt: string;
  updatedAt: string;
  notes: Note[];
  recommendedAction: string;
};

export type LeadFormValues = {
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  opportunityValue?: number;
  status?: LeadStatus;
};

export type LeadUpdateValues = Omit<
  LeadFormValues,
  "status" | "company" | "email" | "phone" | "opportunityValue"
> & {
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  opportunityValue?: number | null;
};

export type CreateNoteValues = {
  leadId: string;
  content: string;
};

export const LEAD_STATUSES: LeadStatus[] = [
  "NEW",
  "CONTACTED",
  "FOLLOW_UP",
  "QUALIFIED",
  "WON",
  "LOST",
];

export const LEAD_CLASSIFICATIONS: LeadClassification[] = [
  "HOT",
  "WARM",
  "COLD",
];
