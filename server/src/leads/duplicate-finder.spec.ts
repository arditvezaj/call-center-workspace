import { DuplicateFinder } from './duplicate-finder';

describe('DuplicateFinder', () => {
  const finder = new DuplicateFinder([
    {
      name: 'Jane Buyer',
      company: 'Acme',
      email: 'jane@example.com',
      phone: '+1 (555) 010-0123',
    },
    { name: 'No Email', phone: '555 010 9999' },
    { name: 'Short', phone: '123' },
  ]);

  it.each([
    ['email in another case', { email: ' JANE@example.com ' }, 'email'],
    ['phone in another format', { phone: '001-555-010-0123' }, 'phone'],
    [
      'phone when the existing lead has no email',
      { phone: '5550109999', email: 'new@example.com' },
      'phone',
    ],
    [
      'shared phone with a different email',
      { phone: '+15550100123', email: 'bob@example.com' },
      null,
    ],
    ['short phone', { phone: '123' }, null],
    [
      'name and company without contact details',
      { name: 'jane  buyer', company: 'ACME' },
      'name and company',
    ],
    [
      'same name with other contact details',
      { name: 'Jane Buyer', company: 'Acme', email: 'other@example.com' },
      null,
    ],
  ])('checks %s', (_, lead, expected) => {
    expect(finder.find({ name: 'Someone', ...lead })?.match ?? null).toBe(
      expected,
    );
  });

  it('returns the matching lead', () => {
    expect(finder.find({ name: 'X', phone: '5550109999' })?.lead.name).toBe(
      'No Email',
    );
  });
});
