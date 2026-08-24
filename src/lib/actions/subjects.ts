import "server-only";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { chapters, subjects } from "@/db/schema";

const nameSchema = z.string().trim().min(1, "Name is required");

export async function addSubject(name: unknown): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const parsed = nameSchema.safeParse(name);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const [existing] = await db.select({ id: subjects.id }).from(subjects).where(eq(subjects.name, parsed.data));
  if (existing) return { ok: false, error: `Subject "${parsed.data}" already exists` };

  const [row] = await db.insert(subjects).values({ name: parsed.data }).returning({ id: subjects.id });
  return { ok: true, id: row.id };
}

export async function addChapter(
  subjectId: unknown,
  name: unknown,
): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const parsedName = nameSchema.safeParse(name);
  if (!parsedName.success) return { ok: false, error: parsedName.error.issues[0].message };

  const parsedSubjectId = z.coerce.number().int().positive().safeParse(subjectId);
  if (!parsedSubjectId.success) return { ok: false, error: "Invalid subject" };

  const [existing] = await db
    .select({ id: chapters.id })
    .from(chapters)
    .where(and(eq(chapters.subjectId, parsedSubjectId.data), eq(chapters.name, parsedName.data)));
  if (existing) return { ok: false, error: `Chapter "${parsedName.data}" already exists in this subject` };

  const [row] = await db
    .insert(chapters)
    .values({ subjectId: parsedSubjectId.data, name: parsedName.data })
    .returning({ id: chapters.id });
  return { ok: true, id: row.id };
}
