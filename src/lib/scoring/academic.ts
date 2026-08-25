import "server-only";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/db";
import { assessments, scores, sessions, students } from "@/db/schema";
import { zScores, mean, trendSlope } from "./stats";

export type AssessmentZRecord = {
  studentId: number;
  assessmentId: number;
  sessionId: number;
  chapterId: number;
  subjectId: number;
  date: string;
  z: number;
};

function effectiveScore(
  type: "written" | "verbal",
  rawScore: string | null,
  criteriaScores: unknown,
): number | null {
  if (type === "written") {
    return rawScore === null ? null : Number(rawScore);
  }

  if (!criteriaScores || typeof criteriaScores !== "object") return null;
  const values = Object.values(criteriaScores as Record<string, unknown>).map(Number);
  if (values.length === 0 || values.some((v) => Number.isNaN(v))) return null;
  return values.reduce((sum, v) => sum + v, 0);
}

/**
 * All per-assessment z-score records for every student in a section.
 * Cohort for each assessment's z-score is "everyone in this section who has
 * a score for this assessment" — an assessment always belongs to exactly one
 * session, and a session always belongs to exactly one section, so this
 * matches the "own section+session cohort" rule in Overview.md §4.1.
 *
 * Students with no score for a given assessment are excluded from that
 * assessment's mean/stddev and don't get a record for it (§10 — not
 * penalized as a 0; absence is tracked separately via attendance).
 */
export async function getSectionAcademicRecords(sectionId: number): Promise<AssessmentZRecord[]> {
  const sectionSessions = await db
    .select({
      id: sessions.id,
      subjectId: sessions.subjectId,
      chapterId: sessions.chapterId,
      date: sessions.date,
    })
    .from(sessions)
    .where(eq(sessions.sectionId, sectionId));

  if (sectionSessions.length === 0) return [];
  const sessionIds = sectionSessions.map((s) => s.id);
  const sessionById = new Map(sectionSessions.map((s) => [s.id, s]));

  const sectionAssessments = await db
    .select({ id: assessments.id, sessionId: assessments.sessionId, type: assessments.type })
    .from(assessments)
    .where(inArray(assessments.sessionId, sessionIds));

  if (sectionAssessments.length === 0) return [];
  const assessmentIds = sectionAssessments.map((a) => a.id);

  const allScores = await db
    .select({
      studentId: scores.studentId,
      assessmentId: scores.assessmentId,
      rawScore: scores.rawScore,
      criteriaScores: scores.criteriaScores,
    })
    .from(scores)
    .where(inArray(scores.assessmentId, assessmentIds));

  const scoresByAssessment = new Map<number, typeof allScores>();
  for (const s of allScores) {
    const list = scoresByAssessment.get(s.assessmentId) ?? [];
    list.push(s);
    scoresByAssessment.set(s.assessmentId, list);
  }

  const records: AssessmentZRecord[] = [];

  for (const assessment of sectionAssessments) {
    const session = sessionById.get(assessment.sessionId);
    if (!session) continue;

    const rows = scoresByAssessment.get(assessment.id) ?? [];
    const withEffective = rows
      .map((r) => ({
        studentId: r.studentId,
        value: effectiveScore(assessment.type, r.rawScore, r.criteriaScores),
      }))
      .filter((r): r is { studentId: number; value: number } => r.value !== null);

    if (withEffective.length === 0) continue;

    const zs = zScores(withEffective.map((r) => r.value));

    withEffective.forEach((r, i) => {
      records.push({
        studentId: r.studentId,
        assessmentId: assessment.id,
        sessionId: assessment.sessionId,
        chapterId: session.chapterId,
        subjectId: session.subjectId,
        date: session.date,
        z: zs[i],
      });
    });
  }

  return records;
}

/** Mean z-score across every assessment a student has a score for. */
export function academicZAvgByStudent(records: AssessmentZRecord[]): Map<number, number> {
  const byStudent = groupBy(records, (r) => r.studentId);
  return new Map([...byStudent].map(([studentId, rs]) => [studentId, mean(rs.map((r) => r.z))]));
}

/** Mean z-score per (student, chapter) — chapter-level strength/weakness. */
export function chapterAggregateByStudent(
  records: AssessmentZRecord[],
): Map<number, Map<number, number>> {
  const byStudent = groupBy(records, (r) => r.studentId);
  const result = new Map<number, Map<number, number>>();

  for (const [studentId, rs] of byStudent) {
    const byChapter = groupBy(rs, (r) => r.chapterId);
    const chapterMap = new Map<number, number>();
    for (const [chapterId, crs] of byChapter) {
      chapterMap.set(chapterId, mean(crs.map((r) => r.z)));
    }
    result.set(studentId, chapterMap);
  }

  return result;
}

/** Per-subject time series of z-scores, ordered by session date. */
export function subjectSeriesByStudent(
  records: AssessmentZRecord[],
): Map<number, Map<number, { date: string; z: number }[]>> {
  const byStudent = groupBy(records, (r) => r.studentId);
  const result = new Map<number, Map<number, { date: string; z: number }[]>>();

  for (const [studentId, rs] of byStudent) {
    const bySubject = groupBy(rs, (r) => r.subjectId);
    const subjectMap = new Map<number, { date: string; z: number }[]>();
    for (const [subjectId, srs] of bySubject) {
      subjectMap.set(
        subjectId,
        [...srs].sort((a, b) => a.date.localeCompare(b.date)).map((r) => ({ date: r.date, z: r.z })),
      );
    }
    result.set(studentId, subjectMap);
  }

  return result;
}

/** Mean z-score per (student, subject) — for per-subject ranking. */
export function subjectZAvgByStudent(records: AssessmentZRecord[]): Map<number, Map<number, number>> {
  const series = subjectSeriesByStudent(records);
  const result = new Map<number, Map<number, number>>();
  for (const [studentId, subjects] of series) {
    const avgMap = new Map<number, number>();
    for (const [subjectId, points] of subjects) {
      avgMap.set(subjectId, mean(points.map((p) => p.z)));
    }
    result.set(studentId, avgMap);
  }
  return result;
}

/**
 * Growth trend per student: OLS slope of z-score over time, across all of
 * that student's assessments (all subjects combined), ordered by session
 * date. Positive = improving, negative = declining, 0 = flat/insufficient data.
 */
export function growthTrendByStudent(records: AssessmentZRecord[]): Map<number, number> {
  const byStudent = groupBy(records, (r) => r.studentId);
  const result = new Map<number, number>();
  for (const [studentId, rs] of byStudent) {
    const ordered = [...rs].sort((a, b) => a.date.localeCompare(b.date));
    result.set(studentId, trendSlope(ordered.map((r) => r.z)));
  }
  return result;
}

/** Active (non-soft-deleted) students in a section. */
export async function getActiveSectionStudents(sectionId: number) {
  return db
    .select()
    .from(students)
    .where(and(eq(students.sectionId, sectionId), isNull(students.deletedAt)));
}

function groupBy<T, K>(items: T[], keyFn: (item: T) => K): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const key = keyFn(item);
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }
  return map;
}
