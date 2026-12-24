export type LeadIdentity = {
  name: string;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
};

export type DuplicateMatch = 'email' | 'phone' | 'name and company';

// Shorter values are extensions or placeholders shared by unrelated leads.
const MIN_PHONE_DIGITS = 7;

/** Finds leads that match one already added. */
export class DuplicateFinder {
  private readonly emails = new Set<string>();
  private readonly emailsByPhone = new Map<string, string[]>();
  private readonly names = new Set<string>();

  constructor(leads: LeadIdentity[] = []) {
    leads.forEach((lead) => this.add(lead));
  }

  add(lead: LeadIdentity): void {
    const email = normalizeText(lead.email);
    const phone = normalizePhone(lead.phone);

    if (email) this.emails.add(email);
    if (phone) {
      this.emailsByPhone.set(phone, [
        ...(this.emailsByPhone.get(phone) ?? []),
        email,
      ]);
    }
    this.names.add(nameKey(lead));
  }

  find(lead: LeadIdentity): DuplicateMatch | null {
    const email = normalizeText(lead.email);
    const phone = normalizePhone(lead.phone);

    if (email && this.emails.has(email)) return 'email';

    // Colleagues can share an office number, so two different emails on the
    // same phone are treated as two people.
    const samePhone = this.emailsByPhone.get(phone) ?? [];
    if (samePhone.some((other) => !other || !email)) return 'phone';

    if (!lead.email && !lead.phone && this.names.has(nameKey(lead))) {
      return 'name and company';
    }

    return null;
  }
}

function normalizeText(value?: string | null): string {
  return value?.trim().replace(/\s+/g, ' ').toLowerCase() ?? '';
}

function normalizePhone(value?: string | null): string {
  const digits = value?.replace(/\D/g, '').replace(/^00/, '') ?? '';
  return digits.length >= MIN_PHONE_DIGITS ? digits : '';
}

function nameKey({ name, company }: LeadIdentity): string {
  return JSON.stringify([normalizeText(name), normalizeText(company)]);
}
