import "server-only";
import { db } from "@/db";
import { settingsWeights } from "@/db/schema";
import {
  getSectionAcademicRecords,
  academicZAvgByStudent,
  growthTrendByStudent,
} from "./academic";
import { getSectionAttendanceSummary } from "./attendance";
import { getSectionBehaviorComposite } from "./behavior";
import { zScores } from "./stats";
import {
  ATTENTION_URGENT_Z,
  ATTENTION_SUPPORT_Z,
  PERFORMANCE_HIGH_Z,
  GROWTH_POSITIVE_SLOPE,
} from "./thresholds";

export type AttentionGroup = "urgent" | "support" | "none";
export type PerformanceGroup = "top_performer" | "plateauing" | "improving" | "at_risk";

export type StudentScorecard = {
  studentId: number;
  academicZAvg: number | null;
  growthTrend: number | null;
  behaviorComposite: number | null;
  attendanceRate: number | null;
  attendanceChronic: boolean;
  composite: number | null; // null if every dimension is missing data
  attentionGroup: AttentionGroup;
  performanceGroup: PerformanceGroup | null; // null if not enough data to place them
};

async function getWeights() {
  const [row] = await db.select().from(settingsWeights).limit(1);
  return {
    academic: Number(row?.academicWeight ?? "0.4"),
    growth: Number(row?.growthWeight ?? "0.2"),
    behavior: Number(row?.behaviorWeight ?? "0.2"),
    attendance: Number(row?.attendanceWeight ?? "0.2"),
  };
}

/**
 * Composite score for every student in a section.
 *
 * The four inputs (§4.6) come in incompatible units — academic z-avg is
 * roughly N(0,1), growth trend is a small OLS slope, attendance is a 0..1
 * rate, behavior is a 1..4 rating. Summing them directly with raw weights
 * would let whichever has the largest natural magnitude dominate regardless
 * of its configured weight. Each dimension is therefore z-scored across the
 * section's cohort first, then combined — so a weight of 0.4 always means
 * "40% of the ranking," independent of the input's native scale.
 *
 * A student missing a dimension entirely (e.g. no behavior observations
 * logged yet, or no attendance taken) has that dimension excluded and the
 * remaining weights renormalized to sum to 1, rather than being scored as if
 * they had the worst — or an average — value on it.
 */
export async function getSectionScorecards(sectionId: number): Promise<Map<number, StudentScorecard>> {
  const weights = await getWeights();

  const records = await getSectionAcademicRecords(sectionId);
  const academicMap = academicZAvgByStudent(records);
  const growthMap = growthTrendByStudent(records);
  const attendanceMap = await getSectionAttendanceSummary(sectionId);
  const behaviorMap = await getSectionBehaviorComposite(sectionId);

  const studentIds = new Set<number>([
    ...academicMap.keys(),
    ...growthMap.keys(),
    ...attendanceMap.keys(),
    ...behaviorMap.keys(),
  ]);

  const academicZ = cohortZScore(academicMap, studentIds);
  const growthZ = cohortZScore(growthMap, studentIds);
  const attendanceZ = cohortZScore(
    new Map([...attendanceMap].map(([id, s]) => [id, s.rate])),
    studentIds,
  );
  const behaviorZ = cohortZScore(behaviorMap, studentIds);

  const result = new Map<number, StudentScorecard>();

  for (const studentId of studentIds) {
    const dims: { z: number; weight: number }[] = [];
    if (academicZ.has(studentId)) dims.push({ z: academicZ.get(studentId)!, weight: weights.academic });
    if (growthZ.has(studentId)) dims.push({ z: growthZ.get(studentId)!, weight: weights.growth });
    if (behaviorZ.has(studentId)) dims.push({ z: behaviorZ.get(studentId)!, weight: weights.behavior });
    if (attendanceZ.has(studentId)) dims.push({ z: attendanceZ.get(studentId)!, weight: weights.attendance });

    const weightTotal = dims.reduce((sum, d) => sum + d.weight, 0);
    const composite =
      dims.length === 0 || weightTotal === 0
        ? null
        : dims.reduce((sum, d) => sum + d.z * d.weight, 0) / weightTotal;

    const attendance = attendanceMap.get(studentId) ?? null;
    const rawAcademic = academicMap.get(studentId) ?? null;
    const rawGrowth = growthMap.get(studentId) ?? null;

    result.set(studentId, {
      studentId,
      academicZAvg: rawAcademic,
      growthTrend: rawGrowth,
      behaviorComposite: behaviorMap.get(studentId) ?? null,
      attendanceRate: attendance?.rate ?? null,
      attendanceChronic: attendance?.chronicallyAbsent ?? false,
      composite,
      attentionGroup: classifyAttention(composite, attendance?.chronicallyAbsent ?? false),
      performanceGroup: classifyPerformance(rawAcademic, rawGrowth),
    });
  }

  return result;
}

function cohortZScore(source: Map<number, number>, studentIds: Set<number>): Map<number, number> {
  const ids = [...studentIds].filter((id) => source.has(id));
  const values = ids.map((id) => source.get(id)!);
  const zs = zScores(values);
  return new Map(ids.map((id, i) => [id, zs[i]]));
}

function classifyAttention(composite: number | null, chronicallyAbsent: boolean): AttentionGroup {
  if (composite === null) return chronicallyAbsent ? "support" : "none";
  if (composite <= ATTENTION_URGENT_Z) return "urgent";
  if (composite <= ATTENTION_SUPPORT_Z || chronicallyAbsent) return "support";
  return "none";
}

function classifyPerformance(
  academicZAvg: number | null,
  growthTrend: number | null,
): PerformanceGroup | null {
  if (academicZAvg === null) return null;

  const highPerformer = academicZAvg >= PERFORMANCE_HIGH_Z;
  const improving = (growthTrend ?? 0) >= GROWTH_POSITIVE_SLOPE;

  if (highPerformer && improving) return "top_performer";
  if (highPerformer && !improving) return "plateauing";
  if (!highPerformer && improving) return "improving";
  return "at_risk";
}
