// Placeholder numbers behind the prototype rules. They are assumptions, not data.
// Every figure on screen that depends on them is labelled as a rough estimate.

export const ASSUMPTIONS = {
  /** Focused hours for one component, by size. */
  sizeHours: { S: 20, M: 60, L: 140 } as const,
  /** Share of weekly hours that turns into real progress. */
  focusFactor: 0.7,
  /** Extra hours it takes to learn one skill well enough to use it on this idea. */
  learnHoursPerSkill: 40,
  /** Placeholder hourly rate for paid help, in rupees. */
  hourlyRateINR: 500,
  /** Tools, travel and small pilot costs, in rupees. */
  baseCashINR: 8000,
  /** Share of a component's hours a partner takes on when they own its main skill. */
  partnerShare: 0.7,
  weeksPerMonth: 4.3,
};

export const ASSUMPTION_LINES = [
  "Small component: about 20 focused hours. Medium: 60. Large: 140. Change sizes on My Idea.",
  "Only 70% of the hours you have turn into progress, because life gets in the way.",
  "Learning a skill well enough to use it here takes about 40 extra hours.",
  "Paid help is priced at ₹500 an hour, a placeholder. Tools, travel and a small pilot add ₹8,000.",
  "A partner takes on about 70% of the hours in the components that rest on their skill.",
];
