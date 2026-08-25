"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import Papa from "papaparse";
import { addStudent, importStudentsFromRows, type CsvImportRowResult } from "@/lib/actions/students";

export type CreateStudentState = { error: string | null };

export async function createStudentAction(
  _prevState: CreateStudentState,
  formData: FormData,
): Promise<CreateStudentState> {
  const optionalFields: Record<string, string> = {};
  const extraKey = String(formData.get("extraFieldKey") ?? "").trim();
  const extraValue = String(formData.get("extraFieldValue") ?? "").trim();
  if (extraKey && extraValue) optionalFields[extraKey] = extraValue;

  const result = await addStudent({
    name: formData.get("name"),
    rollNo: formData.get("rollNo"),
    sectionId: formData.get("sectionId"),
    optionalFields,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath("/students");
  redirect(`/students/${result.id}`);
}

export type ImportStudentsState = { results: CsvImportRowResult[] | null; error: string | null };

export async function importStudentsAction(
  _prevState: ImportStudentsState,
  formData: FormData,
): Promise<ImportStudentsState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { results: null, error: "Choose a CSV file first." };
  }

  const text = await file.text();
  const parsed = Papa.parse<string[]>(text.trim(), { skipEmptyLines: true });
  const [header, ...rows] = parsed.data;

  if (!header) return { results: null, error: "The CSV file is empty." };

  const results = await importStudentsFromRows(header, rows);
  revalidatePath("/students");
  return { results, error: null };
}
