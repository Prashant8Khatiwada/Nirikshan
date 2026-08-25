import "server-only";
import { z } from "zod";
import { db } from "@/db";
import { attendanceRecords } from "@/db/schema";

const entrySchema = z.object({
  studentId: z.coerce.number().int().positive(),
  present: z.boolean(),
});

export async function saveAttendance(
  sectionId: number,
  date: string,
  entries: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = z.array(entrySchema).safeParse(entries);
  if (!parsed.success) return { ok: false, error: "Invalid attendance data" };

  for (const entry of parsed.data) {
    await db
      .insert(attendanceRecords)
      .values({ studentId: entry.studentId, sectionId, date, present: entry.present })
      .onConflictDoUpdate({
        target: [attendanceRecords.studentId, attendanceRecords.date],
        set: { present: entry.present, sectionId },
      });
  }

  return { ok: true };
}
