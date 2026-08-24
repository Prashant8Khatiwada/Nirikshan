"use client";

import { useActionState } from "react";
import { createStudentAction, type CreateStudentState } from "../actions";

const initialState: CreateStudentState = { error: null };

export function NewStudentForm({ sections }: { sections: { id: number; label: string }[] }) {
  const [state, formAction, pending] = useActionState(createStudentAction, initialState);

  return (
    <form action={formAction} className="space-y-4 rounded-lg border border-neutral-200 bg-white p-6">
      <div className="space-y-1">
        <label htmlFor="name" className="block text-sm font-medium text-neutral-700">
          Name
        </label>
        <input
          id="name"
          name="name"
          required
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="rollNo" className="block text-sm font-medium text-neutral-700">
          Roll number
        </label>
        <input
          id="rollNo"
          name="rollNo"
          required
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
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

      <fieldset className="space-y-1 border-t border-neutral-100 pt-3">
        <legend className="text-xs text-neutral-500">Optional extra info (e.g. &ldquo;Guardian phone&rdquo;)</legend>
        <div className="flex gap-2">
          <input
            name="extraFieldKey"
            placeholder="Label"
            className="w-1/3 rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            name="extraFieldValue"
            placeholder="Value"
            className="flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm"
          />
        </div>
      </fieldset>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        {pending ? "Saving..." : "Add student"}
      </button>
    </form>
  );
}
