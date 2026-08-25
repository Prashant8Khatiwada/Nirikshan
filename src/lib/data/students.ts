import "server-only";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { sections, students } from "@/db/schema";

export async function listStudents(sectionId?: number) {
  const conditions = sectionId
    ? and(eq(students.sectionId, sectionId), isNull(students.deletedAt))
    : isNull(students.deletedAt);

  return db
    .select({
      id: students.id,
      name: students.name,
      rollNo: students.rollNo,
      sectionId: students.sectionId,
      sectionName: sections.name,
      sectionClass: sections.class,
    })
    .from(students)
    .innerJoin(sections, eq(students.sectionId, sections.id))
    .where(conditions)
    .orderBy(asc(sections.class), asc(sections.name), asc(students.rollNo));
}

export async function getStudent(id: number) {
  const [row] = await db
    .select({
      id: students.id,
      name: students.name,
      rollNo: students.rollNo,
      sectionId: students.sectionId,
      sectionName: sections.name,
      sectionClass: sections.class,
      optionalFields: students.optionalFields,
    })
    .from(students)
    .innerJoin(sections, eq(students.sectionId, sections.id))
    .where(and(eq(students.id, id), isNull(students.deletedAt)));

  return row ?? null;
}
