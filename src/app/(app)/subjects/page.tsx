import Link from "next/link";
import { db } from "@/db";
import { subjects } from "@/db/schema";
import { asc } from "drizzle-orm";
import { NewSubjectForm } from "./new-subject-form";

export default async function SubjectsPage() {
  const allSubjects = await db.select().from(subjects).orderBy(asc(subjects.name));

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold">Subjects</h1>

      <NewSubjectForm />

      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {allSubjects.map((s) => (
              <tr key={s.id} className="border-t border-neutral-100">
                <td className="px-4 py-2">{s.name}</td>
                <td className="px-4 py-2 text-right">
                  <Link href={`/subjects/${s.id}/chapters`} className="text-neutral-600 hover:underline">
                    Manage chapters
                  </Link>
                </td>
              </tr>
            ))}
            {allSubjects.length === 0 && (
              <tr>
                <td colSpan={2} className="px-4 py-6 text-center text-neutral-400">
                  No subjects yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
