import { createInsertSchema } from "drizzle-zod";
import {
  boolean,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const profilesTable = pgTable("profiles", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  fullName: text("full_name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const learningPathwaysTable = pgTable("learning_pathways", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  domain: text("domain").notNull(),
  difficultyLevel: text("difficulty_level").notNull(),
  learningGoal: text("learning_goal").notNull(),
  summary: text("summary").notNull(),
  estimatedHoursTotal: numeric("estimated_hours_total").notNull(),
  modules: jsonb("modules").notNull(),
  overallProgress: numeric("overall_progress").notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const flashcardDecksTable = pgTable("flashcard_decks", {
  id: uuid("id").defaultRandom().primaryKey(),
  pathwayId: uuid("pathway_id").notNull().references(() => learningPathwaysTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  cards: jsonb("cards").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const quizzesTable = pgTable("quizzes", {
  id: uuid("id").defaultRandom().primaryKey(),
  pathwayId: uuid("pathway_id").notNull().references(() => learningPathwaysTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  questions: jsonb("questions").notNull(),
  score: numeric("score"),
  completed: boolean("completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tutorSessionsTable = pgTable("tutor_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  pathwayId: uuid("pathway_id").notNull().references(() => learningPathwaysTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  messages: jsonb("messages").notNull().default([]),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPathwaySchema = createInsertSchema(learningPathwaysTable);
export const insertDeckSchema = createInsertSchema(flashcardDecksTable);
export const insertQuizSchema = createInsertSchema(quizzesTable);
export const insertTutorSessionSchema = createInsertSchema(tutorSessionsTable);

export type Profile = typeof profilesTable.$inferSelect;
export type Pathway = typeof learningPathwaysTable.$inferSelect;
export type FlashcardDeck = typeof flashcardDecksTable.$inferSelect;
export type Quiz = typeof quizzesTable.$inferSelect;
export type TutorSession = typeof tutorSessionsTable.$inferSelect;
export type ModuleData = {
  id: string;
  moduleNumber: number;
  title: string;
  description: string;
  estimatedMinutes: number;
  keyTakeaways: string[];
  topics: string[];
  completed: boolean;
};
export type FlashcardData = {
  id: string;
  front: string;
  back: string;
  explanation: string;
  difficultyHint: string;
  rating: string | null;
};
export type QuizQuestionData = {
  id: string;
  questionText: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
};
export type TutorMessageData = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};
export const moduleDataSchema = z.object({
  id: z.string(),
  moduleNumber: z.number(),
  title: z.string(),
  description: z.string(),
  estimatedMinutes: z.number(),
  keyTakeaways: z.array(z.string()),
  topics: z.array(z.string()),
  completed: z.boolean(),
});