import {
  pgTable,
  serial,
  integer,
  text,
  varchar,
  date,
  boolean,
  numeric,
  jsonb,
  timestamp,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const assessmentTypeEnum = pgEnum("assessment_type", ["verbal", "written"]);

export const competencyEnum = pgEnum("competency", [
  "self_awareness",
  "self_management",
  "social_awareness",
  "relationship_skills",
  "responsible_decision_making",
]);

// ---------- sections ----------
export const sections = pgTable(
  "sections",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 32 }).notNull(),
    class: integer("class").notNull().default(9),
    ...timestamps,
  },
  (t) => [uniqueIndex("sections_class_name_unique").on(t.class, t.name)],
);

// ---------- students ----------
export const students = pgTable(
  "students",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 128 }).notNull(),
    rollNo: varchar("roll_no", { length: 32 }).notNull(),
    sectionId: integer("section_id")
      .notNull()
      .references(() => sections.id),
    optionalFields: jsonb("optional_fields").notNull().default({}),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("students_section_roll_unique").on(t.sectionId, t.rollNo),
    index("students_section_idx").on(t.sectionId),
  ],
);

// ---------- subjects ----------
export const subjects = pgTable(
  "subjects",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 128 }).notNull(),
    ...timestamps,
  },
  (t) => [uniqueIndex("subjects_name_unique").on(t.name)],
);

// ---------- chapters ----------
export const chapters = pgTable(
  "chapters",
  {
    id: serial("id").primaryKey(),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id),
    name: varchar("name", { length: 128 }).notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("chapters_subject_name_unique").on(t.subjectId, t.name),
    index("chapters_subject_idx").on(t.subjectId),
  ],
);

// ---------- sessions ----------
export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    subjectId: integer("subject_id")
      .notNull()
      .references(() => subjects.id),
    chapterId: integer("chapter_id")
      .notNull()
      .references(() => chapters.id),
    sectionId: integer("section_id")
      .notNull()
      .references(() => sections.id),
    date: date("date").notNull(),
    ...timestamps,
  },
  (t) => [
    index("sessions_section_date_idx").on(t.sectionId, t.date),
    index("sessions_subject_idx").on(t.subjectId),
    index("sessions_chapter_idx").on(t.chapterId),
  ],
);

// ---------- assessments ----------
export const assessments = pgTable(
  "assessments",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("session_id")
      .notNull()
      .references(() => sessions.id),
    type: assessmentTypeEnum("type").notNull(),
    // Required for 'written'. Ignored/derived from criteria for 'verbal'.
    // Enforced in the app layer (addAssessment()), not at the DB level.
    maxMarks: numeric("max_marks", { precision: 6, scale: 2 }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("assessments_session_idx").on(t.sessionId)],
);

// ---------- assessment_criteria (verbal only) ----------
export const assessmentCriteria = pgTable(
  "assessment_criteria",
  {
    id: serial("id").primaryKey(),
    assessmentId: integer("assessment_id")
      .notNull()
      .references(() => assessments.id),
    label: varchar("label", { length: 128 }).notNull(),
    maxPoints: numeric("max_points", { precision: 6, scale: 2 }).notNull(),
    ...timestamps,
  },
  (t) => [index("assessment_criteria_assessment_idx").on(t.assessmentId)],
);

// ---------- scores ----------
export const scores = pgTable(
  "scores",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id")
      .notNull()
      .references(() => students.id),
    assessmentId: integer("assessment_id")
      .notNull()
      .references(() => assessments.id),
    // written
    rawScore: numeric("raw_score", { precision: 6, scale: 2 }),
    // verbal: { [criteriaId]: pointsAwarded }
    criteriaScores: jsonb("criteria_scores"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("scores_student_assessment_unique").on(t.studentId, t.assessmentId),
    index("scores_assessment_idx").on(t.assessmentId),
    index("scores_student_idx").on(t.studentId),
  ],
);

// ---------- attendance_records ----------
export const attendanceRecords = pgTable(
  "attendance_records",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id")
      .notNull()
      .references(() => students.id),
    sectionId: integer("section_id")
      .notNull()
      .references(() => sections.id),
    date: date("date").notNull(),
    present: boolean("present").notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("attendance_student_date_unique").on(t.studentId, t.date),
    index("attendance_section_date_idx").on(t.sectionId, t.date),
  ],
);

// ---------- behavior_observations (Phase 2 — schema only, no UI yet) ----------
export const behaviorObservations = pgTable(
  "behavior_observations",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id")
      .notNull()
      .references(() => students.id),
    sectionId: integer("section_id")
      .notNull()
      .references(() => sections.id),
    date: date("date").notNull(),
    competency: competencyEnum("competency").notNull(),
    rating: integer("rating").notNull(),
    note: text("note"),
    ...timestamps,
  },
  (t) => [
    index("behavior_student_idx").on(t.studentId),
    index("behavior_section_date_idx").on(t.sectionId, t.date),
  ],
);

// ---------- settings_weights (single row) ----------
export const settingsWeights = pgTable("settings_weights", {
  id: integer("id").primaryKey().default(1),
  academicWeight: numeric("academic_weight", { precision: 4, scale: 3 }).notNull().default("0.4"),
  growthWeight: numeric("growth_weight", { precision: 4, scale: 3 }).notNull().default("0.2"),
  behaviorWeight: numeric("behavior_weight", { precision: 4, scale: 3 }).notNull().default("0.2"),
  attendanceWeight: numeric("attendance_weight", { precision: 4, scale: 3 }).notNull().default("0.2"),
  ...timestamps,
});

// ---------- relations ----------
export const sectionsRelations = relations(sections, ({ many }) => ({
  students: many(students),
  sessions: many(sessions),
  attendanceRecords: many(attendanceRecords),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  section: one(sections, { fields: [students.sectionId], references: [sections.id] }),
  scores: many(scores),
  attendanceRecords: many(attendanceRecords),
  behaviorObservations: many(behaviorObservations),
}));

export const subjectsRelations = relations(subjects, ({ many }) => ({
  chapters: many(chapters),
  sessions: many(sessions),
}));

export const chaptersRelations = relations(chapters, ({ one, many }) => ({
  subject: one(subjects, { fields: [chapters.subjectId], references: [subjects.id] }),
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  subject: one(subjects, { fields: [sessions.subjectId], references: [subjects.id] }),
  chapter: one(chapters, { fields: [sessions.chapterId], references: [chapters.id] }),
  section: one(sections, { fields: [sessions.sectionId], references: [sections.id] }),
  assessments: many(assessments),
}));

export const assessmentsRelations = relations(assessments, ({ one, many }) => ({
  session: one(sessions, { fields: [assessments.sessionId], references: [sessions.id] }),
  criteria: many(assessmentCriteria),
  scores: many(scores),
}));

export const assessmentCriteriaRelations = relations(assessmentCriteria, ({ one }) => ({
  assessment: one(assessments, { fields: [assessmentCriteria.assessmentId], references: [assessments.id] }),
}));

export const scoresRelations = relations(scores, ({ one }) => ({
  student: one(students, { fields: [scores.studentId], references: [students.id] }),
  assessment: one(assessments, { fields: [scores.assessmentId], references: [assessments.id] }),
}));

export const attendanceRecordsRelations = relations(attendanceRecords, ({ one }) => ({
  student: one(students, { fields: [attendanceRecords.studentId], references: [students.id] }),
  section: one(sections, { fields: [attendanceRecords.sectionId], references: [sections.id] }),
}));

export const behaviorObservationsRelations = relations(behaviorObservations, ({ one }) => ({
  student: one(students, { fields: [behaviorObservations.studentId], references: [students.id] }),
  section: one(sections, { fields: [behaviorObservations.sectionId], references: [sections.id] }),
}));
