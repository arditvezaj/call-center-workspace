export type LeadIdentity = {
  name: string;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
};

export type DuplicateMatch = 'email' | 'phone' | 'name and company';

// Shorter values are extensions or placeholders shared by unrelated leads.
const MIN_PHONE_DIGITS = 7;

export type Duplicate<T> = { match: DuplicateMatch; lead: T };

/** Finds the lead, among those already added, that another one duplicates. */
export class DuplicateFinder<T extends LeadIdentity> {
  private readonly byEmail = new Map<string, T>();
  private readonly byPhone = new Map<string, T[]>();
  private readonly byName = new Map<string, T>();

  constructor(leads: T[] = []) {
    leads.forEach((lead) => this.add(lead));
  }

  add(lead: T): void {
    const email = normalizeText(lead.email);
    const phone = normalizePhone(lead.phone);

    if (email) this.byEmail.set(email, lead);
    if (phone) {
      this.byPhone.set(phone, [...(this.byPhone.get(phone) ?? []), lead]);
    }
    this.byName.set(nameKey(lead), lead);
  }

  find(lead: LeadIdentity): Duplicate<T> | null {
    const email = normalizeText(lead.email);
    const phone = normalizePhone(lead.phone);

    const sameEmail = email && this.byEmail.get(email);
    if (sameEmail) return { match: 'email', lead: sameEmail };

    // Colleagues can share an office number, so two different emails on the
    // same phone are treated as two people.
    const samePhone = this.byPhone
      .get(phone)
      ?.find((other) => !email || !normalizeText(other.email));
    if (samePhone) return { match: 'phone', lead: samePhone };

    const sameName = this.byName.get(nameKey(lead));
    if (sameName && !email && !normalizeText(lead.phone)) {
      return { match: 'name and company', lead: sameName };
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
