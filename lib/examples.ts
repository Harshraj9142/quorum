/** One-click examples in the planner form: days from today, budget in INR, guests and notes. */
export interface Example {
  label: string;
  days: number;
  budget: number;
  guests: number;
  notes: string;
}

export const EXAMPLES: Example[] = [
  {
    label: "College tech fest",
    days: 40,
    budget: 150000,
    guests: 400,
    notes: "Two seminar halls and an open-air stage. Mostly students, vegetarian food.",
  },
  { label: "Birthday party", days: 12, budget: 25000, guests: 35, notes: "8-year-old's party on our home terrace, evening." },
  {
    label: "AI workshop",
    days: 20,
    budget: 40000,
    guests: 60,
    notes: "Hands-on session, everyone brings a laptop, needs charging points.",
  },
  { label: "Wedding reception", days: 90, budget: 800000, guests: 250, notes: "" },
];
