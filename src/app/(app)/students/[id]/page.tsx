import { notFound } from "next/navigation";
import { getStudent } from "@/lib/data/students";
import { getStudentProfile } from "@/lib/data/student-profile";
import { ATTENTION_LABELS, PERFORMANCE_LABELS } from "@/lib/scoring";

export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const student = await getStudent(Number(id));
  if (!student) notFound();

  const profile = await getStudentProfile(student.id, student.sectionId);
  const { scorecard } = profile;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">{student.name}</h1>
        <p className="text-sm text-neutral-500">
          Roll {student.rollNo} · {student.sectionName} (Class {student.sectionClass})
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          label="Overall rank"
          value={profile.overallRank ? `${profile.overallRank} / ${profile.overallCount}` : "Not enough data"}
        />
        <StatCard
          label="Attendance"
          value={scorecard?.attendanceRate != null ? `${Math.round(scorecard.attendanceRate * 100)}%` : "No data"}
        />
        <StatCard
          label="Status"
          value={scorecard ? ATTENTION_LABELS[scorecard.attentionGroup] : "No data"}
        />
        <StatCard
          label="Trend"
          value={scorecard?.performanceGroup ? PERFORMANCE_LABELS[scorecard.performanceGroup] : "No data"}
        />
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-neutral-700">Per-subject rank</h2>
        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="px-4 py-2 font-medium">Subject</th>
                <th className="px-4 py-2 font-medium">Rank</th>
              </tr>
            </thead>
            <tbody>
              {profile.perSubject.map((s) => (
                <tr key={s.subjectId} className="border-t border-neutral-100">
                  <td className="px-4 py-2">{s.subjectName}</td>
                  <td className="px-4 py-2">
                    {s.rank} / {s.count}
                  </td>
                </tr>
              ))}
              {profile.perSubject.length === 0 && (
                <tr>
                  <td colSpan={2} className="px-4 py-6 text-center text-neutral-400">
                    No assessments recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-neutral-700">Chapter breakdown</h2>
        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-left text-neutral-500">
              <tr>
                <th className="px-4 py-2 font-medium">Chapter</th>
                <th className="px-4 py-2 font-medium">Subject</th>
                <th className="px-4 py-2 font-medium">Relative score</th>
              </tr>
            </thead>
            <tbody>
              {profile.chapters.map((c) => (
                <tr key={c.chapterId} className="border-t border-neutral-100">
                  <td className="px-4 py-2">{c.chapterName}</td>
                  <td className="px-4 py-2 text-neutral-600">{c.subjectName}</td>
                  <td className="px-4 py-2">{describeRelativeScore(c.zAvg)}</td>
                </tr>
              ))}
              {profile.chapters.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-neutral-400">
                    No chapters recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-neutral-700">Behavior</h2>
        <p className="text-sm text-neutral-400">Not tracked yet.</p>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-1 text-lg font-semibold text-neutral-900">{value}</div>
    </div>
  );
}

function describeRelativeScore(z: number): string {
  if (z >= 0.75) return "Strong";
  if (z >= 0.25) return "Above average";
  if (z > -0.25) return "Average";
  if (z > -0.75) return "Below average";
  return "Weak";
}
