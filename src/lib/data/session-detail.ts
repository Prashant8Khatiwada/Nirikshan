import "server-only";
import { eq, inArray, asc } from "drizzle-orm";
import { db } from "@/db";
import {
  assessmentCriteria,
  assessments,
  chapters,
  scores,
  sections,
  sessions,
  students,
  subjects,
} from "@/db/schema";

export async function getSessionDetail(sessionId: number) {
  const [session] = await db
    .select({
      id: sessions.id,
      date: sessions.date,
      sectionId: sessions.sectionId,
      sectionName: sections.name,
      sectionClass: sections.class,
      subjectId: sessions.subjectId,
      subjectName: subjects.name,
      chapterId: sessions.chapterId,
      chapterName: chapters.name,
    })
    .from(sessions)
    .innerJoin(sections, eq(sessions.sectionId, sections.id))
    .innerJoin(subjects, eq(sessions.subjectId, subjects.id))
    .innerJoin(chapters, eq(sessions.chapterId, chapters.id))
    .where(eq(sessions.id, sessionId));

  if (!session) return null;

  const sectionStudents = await db
    .select({ id: students.id, name: students.name, rollNo: students.rollNo })
    .from(students)
    .where(eq(students.sectionId, session.sectionId))
    .orderBy(asc(students.rollNo));

  const sessionAssessments = await db
    .select()
    .from(assessments)
    .where(eq(assessments.sessionId, sessionId));

  const assessmentIds = sessionAssessments.map((a) => a.id);

  const [criteriaRows, scoreRows] = await Promise.all([
    assessmentIds.length
      ? db.select().from(assessmentCriteria).where(inArray(assessmentCriteria.assessmentId, assessmentIds))
      : [],
    assessmentIds.length ? db.select().from(scores).where(inArray(scores.assessmentId, assessmentIds)) : [],
  ]);

  const fullAssessments = sessionAssessments.map((a) => ({
    ...a,
    criteria: criteriaRows.filter((c) => c.assessmentId === a.id),
    scores: scoreRows.filter((s) => s.assessmentId === a.id),
  }));

  return { session, students: sectionStudents, assessments: fullAssessments };
}
