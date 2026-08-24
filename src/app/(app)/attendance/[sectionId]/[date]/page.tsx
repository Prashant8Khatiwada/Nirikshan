import { notFound } from "next/navigation";
import { eq, asc } from "drizzle-orm";
import { db } from "@/db";
import { attendanceRecords, sections, students } from "@/db/schema";
import { getSectionAttendanceSummary } from "@/lib/scoring";
import { sectionLabel } from "@/lib/data/sections";
import { MarkAttendanceForm } from "./form";

export default async function AttendanceForDatePage({
  params,
}: {
  params: Promise<{ sectionId: string; date: string }>;
}) {
  const { sectionId: sectionIdParam, date } = await params;
  const sectionId = Number(sectionIdParam);

  const [section] = await db.select().from(sections).where(eq(sections.id, sectionId));
  if (!section) notFound();

  const [sectionStudents, existingRecords, summary] = await Promise.all([
    db.select().from(students).where(eq(students.sectionId, sectionId)).orderBy(asc(students.rollNo)),
    db.select().from(attendanceRecords).where(eq(attendanceRecords.sectionId, sectionId)),
    getSectionAttendanceSummary(sectionId),
  ]);

  const todaysRecords = new Map(
    existingRecords.filter((r) => r.date === date).map((r) => [r.studentId, r.present]),
  );

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold">{sectionLabel(section)} — Attendance</h1>
        <p className="text-sm text-neutral-500">{date}</p>
      </div>

      <MarkAttendanceForm
        sectionId={sectionId}
        date={date}
        students={sectionStudents.map((s) => ({
          id: s.id,
          name: s.name,
          rollNo: s.rollNo,
          present: todaysRecords.get(s.id) ?? true,
        }))}
      />

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-neutral-700">Attendance so far</h2>
        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Attendance</th>
              </tr>
            </thead>
            <tbody>
              {sectionStudents.map((s) => {
                const stat = summary.get(s.id);
                return (
                  <tr key={s.id} className="border-t border-neutral-100">
                    <td className="px-4 py-2">{s.name}</td>
                    <td className="px-4 py-2">
                      {stat ? `${Math.round(stat.rate * 100)}%` : "No data"}
                      {stat?.chronicallyAbsent && (
                        <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-xs text-red-700">
                          Frequently absent
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
