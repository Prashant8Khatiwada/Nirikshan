import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { attendanceRecords } from "@/db/schema";
import { ATTENDANCE_CHRONIC_THRESHOLD } from "./thresholds";

export type AttendanceSummary = {
  totalDays: number;
  presentDays: number;
  rate: number; // 0..1, NaN-safe (1 when no records yet)
  chronicallyAbsent: boolean;
};

export async function getSectionAttendanceSummary(
  sectionId: number,
): Promise<Map<number, AttendanceSummary>> {
  const rows = await db
    .select({
      studentId: attendanceRecords.studentId,
      present: attendanceRecords.present,
    })
    .from(attendanceRecords)
    .where(eq(attendanceRecords.sectionId, sectionId));

  const byStudent = new Map<number, { total: number; present: number }>();
  for (const r of rows) {
    const entry = byStudent.get(r.studentId) ?? { total: 0, present: 0 };
    entry.total += 1;
    if (r.present) entry.present += 1;
    byStudent.set(r.studentId, entry);
  }

  const result = new Map<number, AttendanceSummary>();
  for (const [studentId, { total, present }] of byStudent) {
    const rate = total === 0 ? 1 : present / total;
    result.set(studentId, {
      totalDays: total,
      presentDays: present,
      rate,
      chronicallyAbsent: total > 0 && 1 - rate >= ATTENDANCE_CHRONIC_THRESHOLD,
    });
  }

  return result;
}
