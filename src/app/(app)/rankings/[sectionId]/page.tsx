import { notFound } from "next/navigation";
import Link from "next/link";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { sections, students, subjects } from "@/db/schema";
import {
  getSectionAcademicRecords,
  subjectZAvgByStudent,
  getSectionScorecards,
  ATTENTION_LABELS,
} from "@/lib/scoring";
import { sectionLabel } from "@/lib/data/sections";

export default async function RankingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ sectionId: string }>;
  searchParams: Promise<{ subject?: string }>;
}) {
  const { sectionId: sectionIdParam } = await params;
  const { subject: subjectParam } = await searchParams;
  const sectionId = Number(sectionIdParam);

  const [section] = await db.select().from(sections).where(eq(sections.id, sectionId));
  if (!section) notFound();

  const [sectionStudents, records, scorecards] = await Promise.all([
    db.select({ id: students.id, name: students.name, rollNo: students.rollNo }).from(students).where(eq(students.sectionId, sectionId)),
    getSectionAcademicRecords(sectionId),
    getSectionScorecards(sectionId),
  ]);
  const studentById = new Map(sectionStudents.map((s) => [s.id, s]));

  const subjectIds = [...new Set(records.map((r) => r.subjectId))];
  const subjectRows = subjectIds.length
    ? await db.select().from(subjects).where(inArray(subjects.id, subjectIds))
    : [];

  const overallRanked = [...scorecards.values()]
    .filter((s) => studentById.has(s.studentId))
    .sort((a, b) => {
      if (a.composite === null) return 1;
      if (b.composite === null) return -1;
      return b.composite - a.composite;
    });

  const activeSubjectId = subjectParam ? Number(subjectParam) : subjectIds[0];
  const subjectZAvg = subjectZAvgByStudent(records);
  const subjectRanked = activeSubjectId
    ? [...subjectZAvg]
        .map(([studentId, m]) => ({ studentId, z: m.get(activeSubjectId) }))
        .filter((r): r is { studentId: number; z: number } => r.z !== undefined && studentById.has(r.studentId))
        .sort((a, b) => b.z - a.z)
    : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold">{sectionLabel(section)} — Rankings</h1>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-neutral-700">Overall</h2>
        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="px-4 py-2 font-medium">#</th>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {overallRanked.map((s, i) => {
                const student = studentById.get(s.studentId);
                if (!student) return null;
                return (
                  <tr key={s.studentId} className="border-t border-neutral-100">
                    <td className="px-4 py-2">{i + 1}</td>
                    <td className="px-4 py-2">
                      <Link href={`/students/${s.studentId}`} className="hover:underline">
                        {student.name}
                      </Link>
                    </td>
                    <td className="px-4 py-2">
                      <StatusBadge group={s.attentionGroup} />
                    </td>
                  </tr>
                );
              })}
              {overallRanked.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-neutral-400">
                    No data yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-neutral-700">By subject</h2>
          <div className="flex gap-2 text-sm">
            {subjectRows.map((s) => (
              <Link
                key={s.id}
                href={`/rankings/${sectionId}?subject=${s.id}`}
                className={`rounded-md px-2 py-1 ${
                  activeSubjectId === s.id ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
                }`}
              >
                {s.name}
              </Link>
            ))}
          </div>
        </div>
        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="px-4 py-2 font-medium">#</th>
                <th className="px-4 py-2 font-medium">Name</th>
              </tr>
            </thead>
            <tbody>
              {subjectRanked.map((s, i) => {
                const student = studentById.get(s.studentId);
                if (!student) return null;
                return (
                  <tr key={s.studentId} className="border-t border-neutral-100">
                    <td className="px-4 py-2">{i + 1}</td>
                    <td className="px-4 py-2">
                      <Link href={`/students/${s.studentId}`} className="hover:underline">
                        {student.name}
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {subjectRanked.length === 0 && (
                <tr>
                  <td colSpan={2} className="px-4 py-6 text-center text-neutral-400">
                    No data yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function StatusBadge({ group }: { group: "none" | "support" | "urgent" }) {
  const styles: Record<typeof group, string> = {
    none: "bg-green-50 text-green-700",
    support: "bg-amber-50 text-amber-700",
    urgent: "bg-red-50 text-red-700",
  };
  return <span className={`rounded px-2 py-0.5 text-xs ${styles[group]}`}>{ATTENTION_LABELS[group]}</span>;
}
