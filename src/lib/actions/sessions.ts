import "server-only";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { assessmentCriteria, assessments, scores, sessions } from "@/db/schema";

type ActionResult<T = Record<string, never>> = ({ ok: true } & T) | { ok: false; error: string };

const sessionInputSchema = z.object({
  subjectId: z.coerce.number().int().positive(),
  chapterId: z.coerce.number().int().positive(),
  sectionId: z.coerce.number().int().positive(),
  date: z.string().min(1),
});

export async function addSession(input: unknown): Promise<ActionResult<{ id: number }>> {
  const parsed = sessionInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const [row] = await db.insert(sessions).values(parsed.data).returning({ id: sessions.id });
  return { ok: true, id: row.id };
}

const criterionSchema = z.object({
  label: z.string().trim().min(1),
  maxPoints: z.coerce.number().positive(),
});

const assessmentInputSchema = z
  .discriminatedUnion("type", [
    z.object({
      sessionId: z.coerce.number().int().positive(),
      type: z.literal("written"),
      maxMarks: z.coerce.number().positive(),
    }),
    z.object({
      sessionId: z.coerce.number().int().positive(),
      type: z.literal("verbal"),
      criteria: z.array(criterionSchema).min(1, "Add at least one checklist item"),
    }),
  ]);

export async function addAssessment(input: unknown): Promise<ActionResult<{ id: number }>> {
  const parsed = assessmentInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  if (parsed.data.type === "written") {
    const [row] = await db
      .insert(assessments)
      .values({ sessionId: parsed.data.sessionId, type: "written", maxMarks: String(parsed.data.maxMarks) })
      .returning({ id: assessments.id });
    return { ok: true, id: row.id };
  }

  const [row] = await db
    .insert(assessments)
    .values({ sessionId: parsed.data.sessionId, type: "verbal" })
    .returning({ id: assessments.id });

  await db.insert(assessmentCriteria).values(
    parsed.data.criteria.map((c) => ({
      assessmentId: row.id,
      label: c.label,
      maxPoints: String(c.maxPoints),
    })),
  );

  return { ok: true, id: row.id };
}

const writtenScoreSchema = z.object({
  studentId: z.coerce.number().int().positive(),
  rawScore: z.coerce.number().min(0).nullable(),
});

export async function saveWrittenScores(
  assessmentId: number,
  entries: { studentId: number; rawScore: number | null }[],
): Promise<ActionResult> {
  const parsed = z.array(writtenScoreSchema).safeParse(entries);
  if (!parsed.success) return { ok: false, error: "Invalid score data" };

  for (const entry of parsed.data) {
    if (entry.rawScore === null) continue;
    await db
      .insert(scores)
      .values({ studentId: entry.studentId, assessmentId, rawScore: String(entry.rawScore) })
      .onConflictDoUpdate({
        target: [scores.studentId, scores.assessmentId],
        set: { rawScore: String(entry.rawScore) },
      });
  }
  return { ok: true };
}

export async function saveVerbalScores(
  assessmentId: number,
  entries: { studentId: number; criteriaScores: Record<string, number> }[],
): Promise<ActionResult> {
  for (const entry of entries) {
    if (Object.keys(entry.criteriaScores).length === 0) continue;
    await db
      .insert(scores)
      .values({ studentId: entry.studentId, assessmentId, criteriaScores: entry.criteriaScores })
      .onConflictDoUpdate({
        target: [scores.studentId, scores.assessmentId],
        set: { criteriaScores: entry.criteriaScores },
      });
  }
  return { ok: true };
}

export async function getAssessmentWithCriteria(assessmentId: number) {
  const [assessment] = await db.select().from(assessments).where(eq(assessments.id, assessmentId));
  if (!assessment) return null;
  const criteria =
    assessment.type === "verbal"
      ? await db.select().from(assessmentCriteria).where(eq(assessmentCriteria.assessmentId, assessmentId))
      : [];
  return { assessment, criteria };
}
