export type LeadStatus =
  | "NEW"
  | "CONTACTED"
  | "FOLLOW_UP"
  | "QUALIFIED"
  | "WON"
  | "LOST";

export type LeadClassification = "HOT" | "WARM" | "COLD";

export type CallOutcome =
  | "CONNECTED"
  | "CALLBACK_REQUESTED"
  | "NOT_INTERESTED"
  | "VOICEMAIL"
  | "NO_ANSWER"
  | "WRONG_NUMBER";

export type Note = {
  id: string;
  leadId: string;
  content: string;
  outcome: CallOutcome | null;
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

export type NoteFormValues = {
  content: string;
  outcome?: CallOutcome;
};

export type CreateNoteValues = NoteFormValues & { leadId: string };

export const CALL_OUTCOMES: CallOutcome[] = [
  "CONNECTED",
  "CALLBACK_REQUESTED",
  "NOT_INTERESTED",
  "VOICEMAIL",
  "NO_ANSWER",
  "WRONG_NUMBER",
];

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

/** A CSV row; the API validates and converts the values. */
export type ImportLeadRow = Partial<
  Record<
    | "name"
    | "company"
    | "email"
    | "phone"
    | "status"
    | "opportunityValue"
    | "lastContactAt",
    string
  >
>;

export type ImportResult = {
  created: number;
  skipped: {
    index: number;
    reason: "DUPLICATE" | "INVALID";
    message: string;
  }[];
};

export type DuplicateLead = {
  match: "email" | "phone" | "name and company";
  lead: Pick<Lead, "id" | "name" | "company">;
};
