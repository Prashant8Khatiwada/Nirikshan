"use client";

import { useActionState, useState } from "react";
import { saveWrittenScoresAction, saveVerbalScoresAction, type FormState } from "../actions";

type Student = { id: number; name: string; rollNo: string };
type Criterion = { id: number; label: string; maxPoints: string };
type Score = { studentId: number; rawScore: string | null; criteriaScores: unknown };
type Assessment = {
  id: number;
  type: "written" | "verbal";
  maxMarks: string | null;
  criteria: Criterion[];
  scores: Score[];
};

const initialState: FormState = { error: null };

export function AssessmentScores({
  sessionId,
  assessment,
  students,
}: {
  sessionId: number;
  assessment: Assessment;
  students: Student[];
}) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-neutral-800">
          {assessment.type === "written" ? `Written — max ${assessment.maxMarks}` : "Verbal checklist"}
        </h3>
      </div>
      {assessment.type === "written" ? (
        <WrittenTable sessionId={sessionId} assessment={assessment} students={students} />
      ) : (
        <VerbalTable sessionId={sessionId} assessment={assessment} students={students} />
      )}
    </div>
  );
}

function WrittenTable({
  sessionId,
  assessment,
  students,
}: {
  sessionId: number;
  assessment: Assessment;
  students: Student[];
}) {
  const boundAction = saveWrittenScoresAction.bind(null, assessment.id, sessionId);
  const [state, formAction, pending] = useActionState(boundAction, initialState);

  const existing = new Map(assessment.scores.map((s) => [s.studentId, s.rawScore]));
  const [values, setValues] = useState<Map<number, string>>(
    new Map(students.map((s) => [s.id, existing.get(s.id) ?? ""])),
  );

  const entries = students.map((s) => ({
    studentId: s.id,
    rawScore: values.get(s.id) ? Number(values.get(s.id)) : null,
  }));

  return (
    <form action={formAction} className="space-y-3">
      <table className="w-full text-sm">
        <thead className="text-left text-neutral-500">
          <tr>
            <th className="py-1 font-medium">Roll</th>
            <th className="py-1 font-medium">Name</th>
            <th className="py-1 font-medium">Score</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id} className="border-t border-neutral-100">
              <td className="py-1">{s.rollNo}</td>
              <td className="py-1">{s.name}</td>
              <td className="py-1">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  max={assessment.maxMarks ?? undefined}
                  value={values.get(s.id) ?? ""}
                  onChange={(e) => setValues(new Map(values).set(s.id, e.target.value))}
                  className="w-24 rounded-md border border-neutral-300 px-2 py-1"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <input type="hidden" name="entries" value={JSON.stringify(entries)} />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save scores"}
      </button>
    </form>
  );
}

function VerbalTable({
  sessionId,
  assessment,
  students,
}: {
  sessionId: number;
  assessment: Assessment;
  students: Student[];
}) {
  const boundAction = saveVerbalScoresAction.bind(null, assessment.id, sessionId);
  const [state, formAction, pending] = useActionState(boundAction, initialState);

  const existingByStudent = new Map(
    assessment.scores.map((s) => [
      s.studentId,
      (s.criteriaScores ?? {}) as Record<string, number>,
    ]),
  );

  const [values, setValues] = useState<Map<number, Record<string, string>>>(
    new Map(
      students.map((s) => {
        const existing = existingByStudent.get(s.id) ?? {};
        const row: Record<string, string> = {};
        for (const c of assessment.criteria) row[c.id] = String(existing[c.id] ?? "");
        return [s.id, row];
      }),
    ),
  );

  function setCell(studentId: number, criterionId: number, value: string) {
    const next = new Map(values);
    next.set(studentId, { ...next.get(studentId), [criterionId]: value });
    setValues(next);
  }

  const entries = students.map((s) => {
    const row = values.get(s.id) ?? {};
    const criteriaScores: Record<string, number> = {};
    for (const c of assessment.criteria) {
      if (row[c.id]) criteriaScores[c.id] = Number(row[c.id]);
    }
    return { studentId: s.id, criteriaScores };
  });

  return (
    <form action={formAction} className="space-y-3 overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-neutral-500">
          <tr>
            <th className="py-1 pr-2 font-medium">Roll</th>
            <th className="py-1 pr-2 font-medium">Name</th>
            {assessment.criteria.map((c) => (
              <th key={c.id} className="py-1 pr-2 font-medium">
                {c.label} <span className="text-neutral-400">(/{c.maxPoints})</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id} className="border-t border-neutral-100">
              <td className="py-1 pr-2">{s.rollNo}</td>
              <td className="py-1 pr-2">{s.name}</td>
              {assessment.criteria.map((c) => (
                <td key={c.id} className="py-1 pr-2">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    max={c.maxPoints}
                    value={values.get(s.id)?.[c.id] ?? ""}
                    onChange={(e) => setCell(s.id, c.id, e.target.value)}
                    className="w-16 rounded-md border border-neutral-300 px-2 py-1"
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <input type="hidden" name="entries" value={JSON.stringify(entries)} />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        {pending ? "Saving..." : "Save scores"}
      </button>
    </form>
  );
}
