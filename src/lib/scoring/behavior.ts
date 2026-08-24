import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { behaviorObservations } from "@/db/schema";

const HALF_LIFE_DAYS = 21;

/**
 * Recency-weighted average of a student's 1-4 competency ratings (exponential
 * decay, ~3-week half-life). Falls back to a flat average automatically —
 * recent observations just end up with weight ~= 1, old ones taper toward 0,
 * so no separate "not enough data" branch is needed.
 *
 * Phase 2 (§8): no UI logs these yet, so this returns an empty map against a
 * real DB until behavior logging ships. The composite layer already treats a
 * missing entry as "exclude this dimension," so that's the correct no-op.
 */
export async function getSectionBehaviorComposite(sectionId: number): Promise<Map<number, number>> {
  const rows = await db
    .select({
      studentId: behaviorObservations.studentId,
      rating: behaviorObservations.rating,
      date: behaviorObservations.date,
    })
    .from(behaviorObservations)
    .where(eq(behaviorObservations.sectionId, sectionId));

  const byStudent = new Map<number, { rating: number; date: string }[]>();
  for (const r of rows) {
    const list = byStudent.get(r.studentId) ?? [];
    list.push({ rating: r.rating, date: r.date });
    byStudent.set(r.studentId, list);
  }

  const now = Date.now();
  const result = new Map<number, number>();

  for (const [studentId, observations] of byStudent) {
    let weightedSum = 0;
    let weightTotal = 0;
    for (const obs of observations) {
      const ageDays = (now - new Date(obs.date).getTime()) / (1000 * 60 * 60 * 24);
      const weight = Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
      weightedSum += obs.rating * weight;
      weightTotal += weight;
    }
    if (weightTotal > 0) result.set(studentId, weightedSum / weightTotal);
  }

  return result;
}
