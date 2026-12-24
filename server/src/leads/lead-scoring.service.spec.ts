import { LeadClassification } from '@prisma/client';
import { LeadScoringService } from './lead-scoring.service';

describe('LeadScoringService', () => {
  let service: LeadScoringService;

  beforeEach(() => {
    service = new LeadScoringService();
  });

  it('calculates a hot lead score and recommendation', () => {
    const result = service.scoreLead({
      email: 'buyer@example.com',
      phone: '+15555550123',
      company: 'Acme Inc',
      opportunityValue: 7500,
      lastContactAt: new Date(),
    });

    expect(result).toEqual({
      score: 100,
      classification: LeadClassification.HOT,
      recommendedAction: 'Call within 24h',
    });
  });

  it('classifies scores from 50 to 79 as warm', () => {
    expect(service.calculateClassification(50)).toBe(LeadClassification.WARM);
    expect(service.calculateClassification(79)).toBe(LeadClassification.WARM);
  });

  it('classifies scores below 50 as cold', () => {
    expect(service.calculateClassification(49)).toBe(LeadClassification.COLD);
  });

  it('does not count old or invalid contact dates as recent', () => {
    const oldDate = new Date();
    oldDate.setDate(oldDate.getDate() - 31);

    expect(service.calculateScore({ lastContactAt: oldDate })).toBe(0);
    expect(service.calculateScore({ lastContactAt: 'invalid-date' })).toBe(0);
  });

  it('matches the expected lead example score', () => {
    expect(
      service.calculateScore({
        name: 'John Doe',
        email: 'john@test.com',
        company: 'ACME',
        phone: '123456',
      }),
    ).toBe(55);
  });
});
