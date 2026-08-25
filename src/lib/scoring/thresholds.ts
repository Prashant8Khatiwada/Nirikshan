// Tuning knobs for classification. Kept as named constants (not inline magic
// numbers) so a later tuning pass doesn't require touching computation logic.

/** Composite z at/below this → "needs urgent support". */
export const ATTENTION_URGENT_Z = -1.0;
/** Composite z at/below this (but above URGENT) → "needs support". */
export const ATTENTION_SUPPORT_Z = -0.25;

/** Missed this fraction (or more) of session days → chronic-absenteeism flag. */
export const ATTENDANCE_CHRONIC_THRESHOLD = 0.1;

/** Academic z at/above this → "high performer" axis of the 2x2. */
export const PERFORMANCE_HIGH_Z = 0;

/** Growth trend slope at/above this → "improving" axis of the 2x2. */
export const GROWTH_POSITIVE_SLOPE = 0.05;
