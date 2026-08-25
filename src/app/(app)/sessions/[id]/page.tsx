import { notFound } from "next/navigation";
import { getSessionDetail } from "@/lib/data/session-detail";
import { AddAssessmentForm } from "./add-assessment-form";
import { AssessmentScores } from "./assessment-scores";

export default async function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await getSessionDetail(Number(id));
  if (!detail) notFound();

  const { session, students, assessments } = detail;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">
          {session.subjectName} — {session.chapterName}
        </h1>
        <p className="text-sm text-neutral-500">
          {session.sectionName} (Class {session.sectionClass}) · {session.date}
        </p>
      </div>

      <div className="space-y-4">
        {assessments.map((a) => (
          <AssessmentScores key={a.id} sessionId={session.id} assessment={a} students={students} />
        ))}
        {assessments.length === 0 && (
          <p className="text-sm text-neutral-400">No assessments added to this session yet.</p>
        )}
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-neutral-700">Add assessment</h2>
        <AddAssessmentForm sessionId={session.id} />
      </section>
    </div>
  );
}
