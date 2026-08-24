import { notFound } from "next/navigation";
import { eq, asc } from "drizzle-orm";
import { db } from "@/db";
import { chapters, subjects } from "@/db/schema";
import { NewChapterForm } from "./new-chapter-form";

export default async function ChaptersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const subjectId = Number(id);

  const [subject] = await db.select().from(subjects).where(eq(subjects.id, subjectId));
  if (!subject) notFound();

  const subjectChapters = await db
    .select()
    .from(chapters)
    .where(eq(chapters.subjectId, subjectId))
    .orderBy(asc(chapters.name));

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold">{subject.name}</h1>
        <p className="text-sm text-neutral-500">Chapters</p>
      </div>

      <NewChapterForm subjectId={subjectId} />

      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
            </tr>
          </thead>
          <tbody>
            {subjectChapters.map((c) => (
              <tr key={c.id} className="border-t border-neutral-100">
                <td className="px-4 py-2">{c.name}</td>
              </tr>
            ))}
            {subjectChapters.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-center text-neutral-400">No chapters yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
