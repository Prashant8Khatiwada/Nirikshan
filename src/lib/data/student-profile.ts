import "server-only";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { chapters, subjects } from "@/db/schema";
import {
  getSectionAcademicRecords,
  chapterAggregateByStudent,
  subjectZAvgByStudent,
  getSectionScorecards,
  type StudentScorecard,
} from "@/lib/scoring";

export type StudentProfile = {
  scorecard: StudentScorecard | null;
  overallRank: number | null;
  overallCount: number;
  perSubject: { subjectId: number; subjectName: string; rank: number; count: number; zAvg: number }[];
  chapters: { chapterId: number; chapterName: string; subjectName: string; zAvg: number }[];
};

export async function getStudentProfile(studentId: number, sectionId: number): Promise<StudentProfile> {
  const [records, scorecards] = await Promise.all([
    getSectionAcademicRecords(sectionId),
    getSectionScorecards(sectionId),
  ]);

  const scorecard = scorecards.get(studentId) ?? null;

  const ranked = [...scorecards.values()]
    .filter((s) => s.composite !== null)
    .sort((a, b) => (b.composite as number) - (a.composite as number));
  const overallRankIdx = ranked.findIndex((s) => s.studentId === studentId);

  const subjectZAvg = subjectZAvgByStudent(records);
  const chapterAvg = chapterAggregateByStudent(records);

  const subjectIds = [...new Set(records.map((r) => r.subjectId))];
  const chapterIds = [...new Set(records.map((r) => r.chapterId))];

  const [subjectRows, chapterRows] = await Promise.all([
    subjectIds.length ? db.select().from(subjects).where(inArray(subjects.id, subjectIds)) : [],
    chapterIds.length ? db.select().from(chapters).where(inArray(chapters.id, chapterIds)) : [],
  ]);
  const subjectNameById = new Map(subjectRows.map((s) => [s.id, s.name]));
  const chapterNameById = new Map(chapterRows.map((c) => [c.id, { name: c.name, subjectId: c.subjectId }]));

  const perSubject: StudentProfile["perSubject"] = [];
  for (const subjectId of subjectIds) {
    const perStudentZ = [...subjectZAvg]
      .map(([sid, subjMap]) => ({ studentId: sid, z: subjMap.get(subjectId) }))
      .filter((r): r is { studentId: number; z: number } => r.z !== undefined)
      .sort((a, b) => b.z - a.z);

    const idx = perStudentZ.findIndex((r) => r.studentId === studentId);
    if (idx === -1) continue;

    perSubject.push({
      subjectId,
      subjectName: subjectNameById.get(subjectId) ?? `Subject ${subjectId}`,
      rank: idx + 1,
      count: perStudentZ.length,
      zAvg: perStudentZ[idx].z,
    });
  }

  const studentChapters = chapterAvg.get(studentId);
  const chapterList: StudentProfile["chapters"] = studentChapters
    ? [...studentChapters].map(([chapterId, zAvg]) => {
        const info = chapterNameById.get(chapterId);
        return {
          chapterId,
          chapterName: info?.name ?? `Chapter ${chapterId}`,
          subjectName: subjectNameById.get(info?.subjectId ?? -1) ?? "",
          zAvg,
        };
      })
    : [];

  return {
    scorecard,
    overallRank: overallRankIdx === -1 ? null : overallRankIdx + 1,
    overallCount: ranked.length,
    perSubject,
    chapters: chapterList,
  };
}
