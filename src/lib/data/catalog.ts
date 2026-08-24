import "server-only";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { chapters, subjects } from "@/db/schema";

export async function getSubjectsWithChapters() {
  const [allSubjects, allChapters] = await Promise.all([
    db.select().from(subjects).orderBy(asc(subjects.name)),
    db.select().from(chapters).orderBy(asc(chapters.name)),
  ]);

  return allSubjects.map((subject) => ({
    ...subject,
    chapters: allChapters.filter((c) => c.subjectId === subject.id),
  }));
}
