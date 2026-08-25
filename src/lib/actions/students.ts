import "server-only";
import { z } from "zod";
import { and, eq, ilike } from "drizzle-orm";
import { db } from "@/db";
import { sections, students } from "@/db/schema";

export const studentInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  rollNo: z.string().trim().min(1, "Roll number is required"),
  sectionId: z.coerce.number().int().positive("Section is required"),
  optionalFields: z.record(z.string(), z.string()).default({}),
});

export type StudentInput = z.infer<typeof studentInputSchema>;
export type AddStudentResult = { ok: true; id: number } | { ok: false; error: string };

/**
 * Single validation/insert path shared by the individual add form and the
 * CSV import flow (Overview.md §6 — "one code path, two entry points").
 */
export async function addStudent(input: unknown): Promise<AddStudentResult> {
  const parsed = studentInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { name, rollNo, sectionId, optionalFields } = parsed.data;

  const [section] = await db.select().from(sections).where(eq(sections.id, sectionId));
  if (!section) return { ok: false, error: `Section ${sectionId} does not exist` };

  const [existing] = await db
    .select({ id: students.id })
    .from(students)
    .where(and(eq(students.sectionId, sectionId), eq(students.rollNo, rollNo)));
  if (existing) {
    return { ok: false, error: `Roll number ${rollNo} already exists in section ${section.name}` };
  }

  const [row] = await db
    .insert(students)
    .values({ name, rollNo, sectionId, optionalFields })
    .returning({ id: students.id });

  return { ok: true, id: row.id };
}

export async function resolveSectionByName(name: string) {
  const matches = await db.select().from(sections).where(ilike(sections.name, name.trim()));
  if (matches.length === 1) return matches[0];
  return null;
}

const CSV_KNOWN_COLUMNS = new Set(["name", "roll_no", "section_name"]);

export type CsvImportRowResult =
  | { row: number; ok: true; id: number; name: string }
  | { row: number; ok: false; error: string };

/**
 * Parses already-split CSV rows (header + data rows as string[][]) and
 * inserts each via addStudent(), so validation matches the individual-add
 * flow exactly. Required columns: name, roll_no, section_name. Any other
 * column is collected into optionalFields as-is (Overview.md §10).
 */
export async function importStudentsFromRows(
  header: string[],
  rows: string[][],
): Promise<CsvImportRowResult[]> {
  const normalizedHeader = header.map((h) => h.trim().toLowerCase());
  const results: CsvImportRowResult[] = [];

  for (const requiredCol of ["name", "roll_no", "section_name"]) {
    if (!normalizedHeader.includes(requiredCol)) {
      return [
        {
          row: 0,
          ok: false,
          error: `Missing required column "${requiredCol}". Expected: name, roll_no, section_name`,
        },
      ];
    }
  }

  for (let i = 0; i < rows.length; i++) {
    const rowNum = i + 2; // 1-indexed + header row
    const record: Record<string, string> = {};
    normalizedHeader.forEach((col, idx) => {
      record[col] = (rows[i][idx] ?? "").trim();
    });

    const section = await resolveSectionByName(record.section_name);
    if (!section) {
      results.push({
        row: rowNum,
        ok: false,
        error: `Section "${record.section_name}" not found (create it under Subjects/Sections first)`,
      });
      continue;
    }

    const optionalFields: Record<string, string> = {};
    for (const [col, value] of Object.entries(record)) {
      if (!CSV_KNOWN_COLUMNS.has(col) && value) optionalFields[col] = value;
    }

    const result = await addStudent({
      name: record.name,
      rollNo: record.roll_no,
      sectionId: section.id,
      optionalFields,
    });

    results.push(
      result.ok
        ? { row: rowNum, ok: true, id: result.id, name: record.name }
        : { row: rowNum, ok: false, error: result.error },
    );
  }

  return results;
}
