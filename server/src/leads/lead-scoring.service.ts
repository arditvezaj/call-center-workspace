import { Injectable } from '@nestjs/common';
import { Lead, LeadClassification, LeadStatus, Note } from '@prisma/client';

export type LeadScoringInput = {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  opportunityValue?: number | null;
  lastContactAt?: Date | string | null;
};

export type LeadScoreResult = {
  score: number;
  classification: LeadClassification;
  recommendedAction: string;
};

export type LeadWithNotes = Lead & { notes: Note[] };
export type LeadResponse = LeadWithNotes & { recommendedAction: string };

export const LEAD_INCLUDE = {
  notes: { orderBy: { createdAt: 'desc' } },
} as const;

export function isClosed(status: LeadStatus): boolean {
  return status === LeadStatus.WON || status === LeadStatus.LOST;
}

@Injectable()
export class LeadScoringService {
  calculateScore(lead: LeadScoringInput): number {
    let score = 0;

    if (lead.email) score += 20;
    if (lead.phone) score += 20;
    if (lead.company) score += 15;

    if (lead.opportunityValue && lead.opportunityValue > 5000) {
      score += 25;
    }

    if (lead.lastContactAt) {
      const days =
        (Date.now() - new Date(lead.lastContactAt).getTime()) /
        (1000 * 60 * 60 * 24);

      if (days >= 0 && days < 7) score += 20;
      else if (days >= 0 && days < 30) score += 10;
    }

    return Math.min(score, 100);
  }

  calculateClassification(score: number): LeadClassification {
    return this.classify(score);
  }

  classify(score: number): LeadClassification {
    if (score >= 80) {
      return LeadClassification.HOT;
    }

    if (score >= 50) {
      return LeadClassification.WARM;
    }

    return LeadClassification.COLD;
  }

  getRecommendedAction(classification: LeadClassification): string {
    return this.recommendedAction(classification);
  }

  recommendedAction(classification: LeadClassification | string): string {
    switch (classification) {
      case LeadClassification.HOT:
        return 'Call within 24h';
      case LeadClassification.WARM:
        return 'Schedule follow-up';
      default:
        return 'Nurture lead';
    }
  }

  /**
   * Builds the API representation of a lead. The score depends on how recent
   * the last contact is, so it is recalculated on every read rather than
   * trusting the stored value, which goes stale as days pass.
   */
  toResponse(lead: LeadWithNotes): LeadResponse {
    return {
      ...lead,
      ...this.scoreLead(lead),
      recommendedAction: this.nextAction(lead),
    };
  }

  private nextAction(lead: LeadWithNotes): string {
    if (isClosed(lead.status)) return 'No action needed';
    if (lead.followUpAt && lead.followUpAt.getTime() <= Date.now()) {
      return 'Follow up now';
    }

    return this.scoreLead(lead).recommendedAction;
  }

  scoreLead(lead: LeadScoringInput): LeadScoreResult {
    const score = this.calculateScore(lead);
    const classification = this.calculateClassification(score);

    return {
      score,
      classification,
      recommendedAction: this.getRecommendedAction(classification),
    };
  }
}
