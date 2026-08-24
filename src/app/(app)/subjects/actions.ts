"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addSubject, addChapter } from "@/lib/actions/subjects";

export type FormState = { error: string | null };
const noError: FormState = { error: null };

export async function createSubjectAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const result = await addSubject(formData.get("name"));
  if (!result.ok) return { error: result.error };
  revalidatePath("/subjects");
  redirect(`/subjects/${result.id}/chapters`);
}

export async function createChapterAction(
  subjectId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await addChapter(subjectId, formData.get("name"));
  if (!result.ok) return { error: result.error };
  revalidatePath(`/subjects/${subjectId}/chapters`);
  return noError;
}
