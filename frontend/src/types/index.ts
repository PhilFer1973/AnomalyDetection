export type RiskLevel = "Low" | "Medium" | "High";

export type ReviewOutcome =
  | "Correct posting - no issue"
  | "Genuine error - correction needed"
  | "Unusual but acceptable"
  | "Policy or tax issue"
  | "Duplicate or reversal issue"
  | "Insufficient support or explanation"
  | "Needs further review";

export type ReviewAction =
  | "No action required"
  | "Correction to be made"
  | "Corrected"
  | "Accepted as immaterial - logged"
  | "Escalated"
  | "Awaiting support"
  | "Rule added or amended";
