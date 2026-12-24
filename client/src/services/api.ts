import axios from "axios";
import type {
  CreateNoteValues,
  DuplicateLead,
  ImportLeadRow,
  ImportResult,
  Lead,
  LeadFormValues,
  LeadStatus,
  LeadUpdateValues,
} from "@/types/lead";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const message = getApiErrorMessage(error.response?.data);
      return Promise.reject(new Error(message));
    }

    return Promise.reject(error);
  },
);

export async function getLeads(): Promise<Lead[]> {
  const { data } = await api.get<Lead[]>("/leads");
  return data;
}

export async function getLead(id: string): Promise<Lead> {
  const { data } = await api.get<Lead>(`/leads/${id}`);
  return data;
}

export async function createLead(payload: LeadFormValues): Promise<Lead> {
  const { data } = await api.post<Lead>("/leads", cleanCreatePayload(payload));
  return data;
}

/** Pass `excludeId` when editing, so the lead does not match itself. */
export async function checkDuplicate(
  { name, company, email, phone }: LeadFormValues,
  excludeId?: string,
): Promise<DuplicateLead | null> {
  const { data } = await api.post<{ duplicate: DuplicateLead | null }>(
    "/leads/check-duplicate",
    cleanCreatePayload({ name, company, email, phone, excludeId }),
  );
  return data.duplicate;
}

export async function importLeads(
  leads: ImportLeadRow[],
): Promise<ImportResult> {
  const { data } = await api.post<ImportResult>("/leads/import", { leads });
  return data;
}

export async function updateLead(
  id: string,
  payload: LeadFormValues,
): Promise<Lead> {
  const { data } = await api.patch<Lead>(
    `/leads/${id}`,
    buildUpdatePayload(payload),
  );
  return data;
}

export async function updateLeadStatus(
  id: string,
  status: LeadStatus,
): Promise<Lead> {
  const { data } = await api.patch<Lead>(`/leads/${id}/status`, { status });
  return data;
}

export async function updateFollowUp(
  id: string,
  followUpAt: string | null,
): Promise<Lead> {
  const { data } = await api.patch<Lead>(`/leads/${id}/follow-up`, {
    followUpAt,
  });
  return data;
}

export async function deleteLead(id: string): Promise<Lead> {
  const { data } = await api.delete<Lead>(`/leads/${id}`);
  return data;
}

export async function createNote(payload: CreateNoteValues): Promise<unknown> {
  const { data } = await api.post("/notes", payload);
  return data;
}

function cleanCreatePayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload)
      .map(([key, value]) => [
        key,
        typeof value === "string" ? value.trim() : value,
      ])
      .filter(([, value]) => value !== "" && value != null),
  ) as T;
}

function buildUpdatePayload(payload: LeadFormValues): LeadUpdateValues {
  return {
    name: payload.name.trim(),
    company: normalizeOptionalText(payload.company),
    email: normalizeOptionalText(payload.email),
    phone: normalizeOptionalText(payload.phone),
    opportunityValue: payload.opportunityValue ?? null,
  };
}

function normalizeOptionalText(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function getApiErrorMessage(data: unknown) {
  if (
    data &&
    typeof data === "object" &&
    "message" in data &&
    typeof data.message === "string"
  ) {
    return data.message;
  }

  if (
    data &&
    typeof data === "object" &&
    "message" in data &&
    Array.isArray(data.message)
  ) {
    return data.message.join(" ");
  }

  return "The request failed. Please try again.";
}
