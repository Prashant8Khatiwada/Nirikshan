// Plain-language UI labels for internal classification terms. Never render
// "z-score," "composite," "tier," "quadrant," etc. directly — see Overview.md §6.
import type { AttentionGroup, PerformanceGroup } from "./composite";

export const ATTENTION_LABELS: Record<AttentionGroup, string> = {
  none: "On track",
  support: "Needs attention",
  urgent: "Needs urgent support",
};

export const PERFORMANCE_LABELS: Record<PerformanceGroup, string> = {
  top_performer: "Top performer",
  plateauing: "Steady",
  improving: "Improving",
  at_risk: "Needs support",
};

export const COMPETENCY_LABELS: Record<
  "self_awareness" | "self_management" | "social_awareness" | "relationship_skills" | "responsible_decision_making",
  string
> = {
  self_awareness: "Focus",
  self_management: "Self-control",
  social_awareness: "Awareness of others",
  relationship_skills: "Teamwork",
  responsible_decision_making: "Responsibility",
};
