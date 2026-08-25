"use client";

import { useActionState, useState } from "react";
import { createSessionAction, type FormState } from "../actions";

type Subject = { id: number; name: string; chapters: { id: number; name: string }[] };

const initialState: FormState = { error: null };

export function NewSessionForm({
  subjects,
  sections,
}: {
  subjects: Subject[];
  sections: { id: number; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(createSessionAction, initialState);
  const [subjectId, setSubjectId] = useState<string>("");

  const chapters = subjects.find((s) => String(s.id) === subjectId)?.chapters ?? [];

  return (
    <form action={formAction} className="space-y-4 rounded-lg border border-neutral-200 bg-white p-6">
      <div className="space-y-1">
        <label htmlFor="subjectId" className="block text-sm font-medium text-neutral-700">
          Subject
        </label>
        <select
          id="subjectId"
          name="subjectId"
          required
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
        >
          <option value="">Select a subject</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor="chapterId" className="block text-sm font-medium text-neutral-700">
          Chapter
        </label>
        <select
          id="chapterId"
          name="chapterId"
          required
          disabled={!subjectId}
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm disabled:bg-neutral-100"
        >
          <option value="">Select a chapter</option>
          {chapters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor="sectionId" className="block text-sm font-medium text-neutral-700">
          Section
        </label>
        <select
          id="sectionId"
          name="sectionId"
          required
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
        >
          <option value="">Select a section</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor="date" className="block text-sm font-medium text-neutral-700">
          Date
        </label>
        <input
          id="date"
          name="date"
          type="date"
          required
          defaultValue={new Date().toISOString().slice(0, 10)}
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
      </div>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        {pending ? "Creating..." : "Create session"}
      </button>
    </form>
  );
}
