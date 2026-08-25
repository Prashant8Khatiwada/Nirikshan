"use client";

import { useActionState } from "react";
import { createSubjectAction, type FormState } from "./actions";

const initialState: FormState = { error: null };

export function NewSubjectForm() {
  const [state, formAction, pending] = useActionState(createSubjectAction, initialState);

  return (
    <form action={formAction} className="flex items-start gap-2 rounded-lg border border-neutral-200 bg-white p-4">
      <div className="flex-1">
        <input
          name="name"
          placeholder="e.g. Mathematics"
          required
          className="w-full rounded-md border border-neutral-300 px-3 py-2 text-sm"
        />
        {state.error && <p className="mt-1 text-sm text-red-600">{state.error}</p>}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        {pending ? "Adding..." : "Add subject"}
      </button>
    </form>
  );
}
