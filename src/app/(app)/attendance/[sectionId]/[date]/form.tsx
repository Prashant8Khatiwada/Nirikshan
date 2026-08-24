"use client";

import { useActionState, useState } from "react";
import { saveAttendanceAction, type FormState } from "../../actions";

type StudentRow = { id: number; name: string; rollNo: string; present: boolean };

const initialState: FormState = { error: null, saved: false };

export function MarkAttendanceForm({
  sectionId,
  date,
  students,
}: {
  sectionId: number;
  date: string;
  students: StudentRow[];
}) {
  const boundAction = saveAttendanceAction.bind(null, sectionId, date);
  const [state, formAction, pending] = useActionState(boundAction, initialState);
  const [present, setPresent] = useState<Map<number, boolean>>(
    new Map(students.map((s) => [s.id, s.present])),
  );

  const entries = students.map((s) => ({ studentId: s.id, present: present.get(s.id) ?? true }));

  return (
    <form action={formAction} className="space-y-3">
      <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-neutral-500">
            <tr>
              <th className="px-4 py-2 font-medium">Roll</th>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Present</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id} className="border-t border-neutral-100">
                <td className="px-4 py-2">{s.rollNo}</td>
                <td className="px-4 py-2">{s.name}</td>
                <td className="px-4 py-2">
                  <input
                    type="checkbox"
                    checked={present.get(s.id) ?? true}
                    onChange={(e) => setPresent(new Map(present).set(s.id, e.target.checked))}
                    className="h-4 w-4"
                  />
                </td>
              </tr>
            ))}
            {students.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-neutral-400">
                  No students in this section.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <input type="hidden" name="entries" value={JSON.stringify(entries)} />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.saved && !state.error && <p className="text-sm text-green-700">Saved.</p>}
      <button
        type="submit"
        disabled={pending || students.length === 0}
        className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save attendance"}
      </button>
    </form>
  );
}
