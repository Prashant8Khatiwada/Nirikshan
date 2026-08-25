/** Pure statistics helpers — no DB access, unit-testable in isolation. */

export function mean(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function stddev(values: number[], avg = mean(values)): number {
  const variance = values.reduce((sum, v) => sum + (v - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * z-scores for a cohort. Degenerate cohorts (stddev = 0, e.g. everyone scored
 * the same, or only one student has a score) get z = 0 for every member
 * rather than NaN/Infinity — see Overview.md §10.
 */
export function zScores(values: number[]): number[] {
  if (values.length === 0) return [];
  const avg = mean(values);
  const sd = stddev(values, avg);
  if (sd === 0) return values.map(() => 0);
  return values.map((v) => (v - avg) / sd);
}

/**
 * Ordinary-least-squares slope of y against its own index (0, 1, 2, ...).
 * Used as the "growth trend" signal — positive slope = improving over time.
 * Returns 0 for fewer than 2 points (no trend can be inferred).
 */
export function trendSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;

  const xs = values.map((_, i) => i);
  const xMean = mean(xs);
  const yMean = mean(values);

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - xMean) * (values[i] - yMean);
    den += (xs[i] - xMean) ** 2;
  }

  return den === 0 ? 0 : num / den;
}
