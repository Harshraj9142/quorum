import type { Deliverable } from "@/lib/types";

/** One fix pass on one deliverable, as shown in the review log. */
export interface FixRecord {
  round: number;
  deliverable: Deliverable;
  changes: string[];
}
