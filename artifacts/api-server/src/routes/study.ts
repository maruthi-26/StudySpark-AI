import { Router, type IRouter, type Request } from "express";
import { getAuth } from "@clerk/express";
import { and, desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { db, flashcardDecksTable, learningPathwaysTable, quizzesTable, tutorSessionsTable, type FlashcardData, type ModuleData, type QuizQuestionData, type TutorMessageData } from "@workspace/db";
import {
  CreatePathwayBody,
  CreatePathwayResponse,
  GenerateFlashcardsBody,
  GenerateFlashcardsResponse,
  GenerateFlashcardsParams,
  GenerateQuizBody,
  GenerateQuizResponse,
  GenerateQuizParams,
  GetDashboardResponse,
  GetFlashcardDeckParams,
  GetFlashcardDeckResponse,
  GetPathwayParams,
  GetPathwayResponse,
  GetQuizParams,
  GetQuizResponse,
  GetTutorSessionParams,
  GetTutorSessionResponse,
  ListPathwaysResponse,
  SendTutorMessageBody,
  SendTutorMessageParams,
  SendTutorMessageResponse,
  SubmitQuizBody,
  SubmitQuizParams,
  SubmitQuizResponse,
  UpdatePathwayProgressBody,
  UpdatePathwayProgressParams,
  UpdatePathwayProgressResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

function userIdFrom(req: Request): string | null {
  return getAuth(req).userId ?? null;
}

function requireUser(req: Request, res: { status: (code: number) => { json: (body: unknown) => unknown } }): string | null {
  const userId = userIdFrom(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in to continue" });
    return null;
  }
  return userId;
}

function asNumber(value: string | number | null | undefined): number {
  return Number(value ?? 0);
}

function pathwaySummary(row: typeof learningPathwaysTable.$inferSelect) {
  return {
    id: row.id,
    title: row.title,
    domain: row.domain,
    difficultyLevel: row.difficultyLevel,
    learningGoal: row.learningGoal,
    summary: row.summary,
    estimatedHoursTotal: asNumber(row.estimatedHoursTotal),
    moduleCount: Array.isArray(row.modules) ? row.modules.length : 0,
    overallProgress: asNumber(row.overallProgress),
    createdAt: row.createdAt.toISOString(),
  };
}

function deckShape(row: typeof flashcardDecksTable.$inferSelect) {
  return {
    id: row.id,
    pathwayId: row.pathwayId,
    title: row.title,
    cards: row.cards,
    createdAt: row.createdAt.toISOString(),
  };
}

function quizShape(row: typeof quizzesTable.$inferSelect) {
  return {
    id: row.id,
    pathwayId: row.pathwayId,
    title: row.title,
    questions: row.questions,
    completed: row.completed,
    score: row.score === null ? null : asNumber(row.score),
    createdAt: row.createdAt.toISOString(),
  };
}

async function generateJson(prompt: string): Promise<Record<string, unknown>> {
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  const result = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: { responseMimeType: "application/json", maxOutputTokens: 8192 },
  });
  const text = result.text;
  if (!text) throw new Error("Gemini returned an empty response");
  return JSON.parse(text) as Record<string, unknown>;
}

type PathwayInput = {
  title: string;
  domain: "STEM" | "Humanities" | "Business" | "Languages" | "General";
  difficultyLevel: "Beginner" | "Intermediate" | "Advanced";
  learningGoal: "Conceptual Understanding" | "Exam Prep" | "Practical Application" | "Quick Overview";
  contextNotes?: string;
};

function validationMessage(
  params: { success: boolean; error?: { message: string } },
  body: { success: boolean; error?: { message: string } },
): string {
  return params.error?.message ?? body.error?.message ?? "Invalid request";
}

async function pathwayFromAi(input: PathwayInput) {
  const prompt = `You are StudySpark AI, an expert instructional designer. Create a structured learning pathway as valid JSON only.
Topic: ${input.title}
Domain: ${input.domain}
Current level: ${input.difficultyLevel}
Learning goal: ${input.learningGoal}
Reference notes: ${input.contextNotes ?? "None"}
Return exactly: {"title": string, "summary": string, "estimatedHoursTotal": number, "modules": [{"moduleNumber": number, "title": string, "description": string, "estimatedMinutes": number, "keyTakeaways": string[], "topics": string[]}]}
Create 4 to 6 modules in a logical sequence. Keep explanations practical and specific.`;
  const result = await generateJson(prompt);
  const modules = Array.isArray(result.modules) ? result.modules : [];
  return {
    title: String(result.title ?? input.title),
    summary: String(result.summary ?? `A guided pathway for learning ${input.title}.`),
    estimatedHoursTotal: Number(result.estimatedHoursTotal ?? 4),
    modules: modules.map((module, index) => {
      const item = module as Record<string, unknown>;
      return {
        id: randomUUID(),
        moduleNumber: Number(item.moduleNumber ?? index + 1),
        title: String(item.title ?? `Module ${index + 1}`),
        description: String(item.description ?? ""),
        estimatedMinutes: Number(item.estimatedMinutes ?? 30),
        keyTakeaways: Array.isArray(item.keyTakeaways) ? item.keyTakeaways.map(String) : [],
        topics: Array.isArray(item.topics) ? item.topics.map(String) : [],
        completed: false,
      } satisfies ModuleData;
    }),
  };
}

router.get("/dashboard", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const pathways = await db
    .select()
    .from(learningPathwaysTable)
    .where(eq(learningPathwaysTable.userId, userId))
    .orderBy(desc(learningPathwaysTable.createdAt));
  const pathwayData = pathways.map(pathwaySummary);
  const averageMastery = pathwayData.length
    ? pathwayData.reduce((sum, item) => sum + item.overallProgress, 0) / pathwayData.length
    : 0;
  const payload = {
    user: { name: "Learner", initials: "LS", level: "Explorer" },
    stats: {
      activePathways: pathwayData.length,
      hoursLearned: Math.round(pathwayData.reduce((sum, item) => sum + item.estimatedHoursTotal * item.overallProgress / 100, 0) * 10) / 10,
      currentStreak: pathwayData.length ? 3 : 0,
      averageMastery: Math.round(averageMastery),
    },
    pathways: pathwayData,
    recentActivity: pathwayData.slice(0, 4).map((item) => ({
      id: item.id,
      type: "pathway",
      title: item.title,
      detail: `${Math.round(item.overallProgress)}% complete`,
      createdAt: item.createdAt,
    })),
  };
  res.json(GetDashboardResponse.parse(payload));
});

router.get("/pathways", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const rows = await db.select().from(learningPathwaysTable).where(eq(learningPathwaysTable.userId, userId)).orderBy(desc(learningPathwaysTable.createdAt));
  res.json(ListPathwaysResponse.parse(rows.map(pathwaySummary)));
});

router.post("/pathways", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const parsed = CreatePathwayBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  try {
    const generated = await pathwayFromAi(parsed.data);
    const [row] = await db.insert(learningPathwaysTable).values({
      userId,
      title: generated.title,
      domain: parsed.data.domain,
      difficultyLevel: parsed.data.difficultyLevel,
      learningGoal: parsed.data.learningGoal,
      summary: generated.summary,
      estimatedHoursTotal: String(generated.estimatedHoursTotal),
      modules: generated.modules,
    }).returning();
    res.status(201).json(CreatePathwayResponse.parse(pathwaySummary(row)));
  } catch (error) {
    req.log.error({ err: error }, "Pathway generation failed");
    res.status(502).json({ error: "The AI tutor could not generate this pathway. Please try again." });
  }
});

router.get("/pathways/:pathwayId", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const params = GetPathwayParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db.select().from(learningPathwaysTable).where(and(eq(learningPathwaysTable.id, params.data.pathwayId), eq(learningPathwaysTable.userId, userId)));
  if (!row) {
    res.status(404).json({ error: "Pathway not found" });
    return;
  }
  const [decks, quizzes] = await Promise.all([
    db.select().from(flashcardDecksTable).where(and(eq(flashcardDecksTable.pathwayId, row.id), eq(flashcardDecksTable.userId, userId))).orderBy(desc(flashcardDecksTable.createdAt)),
    db.select().from(quizzesTable).where(and(eq(quizzesTable.pathwayId, row.id), eq(quizzesTable.userId, userId))).orderBy(desc(quizzesTable.createdAt)),
  ]);
  res.json(GetPathwayResponse.parse({
    ...pathwaySummary(row),
    modules: row.modules,
    recentDecks: decks.slice(0, 3).map(deckShape),
    recentQuizzes: quizzes.slice(0, 3).map(quizShape),
  }));
});

router.patch("/pathways/:pathwayId", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const params = UpdatePathwayProgressParams.safeParse(req.params);
  const parsed = UpdatePathwayProgressBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: validationMessage(params, parsed) });
    return;
  }
  const [row] = await db.select().from(learningPathwaysTable).where(and(eq(learningPathwaysTable.id, params.data.pathwayId), eq(learningPathwaysTable.userId, userId)));
  if (!row) {
    res.status(404).json({ error: "Pathway not found" });
    return;
  }
  const modules = Array.isArray(row.modules) ? (row.modules as ModuleData[]) : [];
  const updatedModules = modules.map((module) => module.id === parsed.data.moduleId ? { ...module, completed: parsed.data.completed } : module);
  const progress = updatedModules.length ? updatedModules.filter((module) => module.completed).length / updatedModules.length * 100 : 0;
  const [updated] = await db.update(learningPathwaysTable).set({ modules: updatedModules, overallProgress: String(progress) }).where(eq(learningPathwaysTable.id, row.id)).returning();
  res.json(UpdatePathwayProgressResponse.parse(pathwaySummary(updated)));
});

router.post("/pathways/:pathwayId/flashcards", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const params = GenerateFlashcardsParams.safeParse(req.params);
  const parsed = GenerateFlashcardsBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: validationMessage(params, parsed) });
    return;
  }
  const [pathway] = await db.select().from(learningPathwaysTable).where(and(eq(learningPathwaysTable.id, params.data.pathwayId), eq(learningPathwaysTable.userId, userId)));
  if (!pathway) {
    res.status(404).json({ error: "Pathway not found" });
    return;
  }
  try {
    const result = await generateJson(`Create ${parsed.data.cardCount ?? 8} useful flashcards for ${pathway.title}. Focus on ${parsed.data.topicContext}. Return JSON only: {"deckTitle": string, "cards": [{"front": string, "back": string, "explanation": string, "difficultyHint": string}]}.`);
    const cards = (Array.isArray(result.cards) ? result.cards : []).map((card) => {
      const item = card as Record<string, unknown>;
      return { id: randomUUID(), front: String(item.front ?? ""), back: String(item.back ?? ""), explanation: String(item.explanation ?? ""), difficultyHint: String(item.difficultyHint ?? "medium"), rating: null } satisfies FlashcardData;
    });
    const [row] = await db.insert(flashcardDecksTable).values({ pathwayId: pathway.id, userId, title: String(result.deckTitle ?? `${pathway.title} essentials`), cards }).returning();
    res.status(201).json(GenerateFlashcardsResponse.parse(deckShape(row)));
  } catch (error) {
    req.log.error({ err: error }, "Flashcard generation failed");
    res.status(502).json({ error: "The AI tutor could not generate flashcards. Please try again." });
  }
});

router.get("/flashcards/:deckId", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const params = GetFlashcardDeckParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db.select().from(flashcardDecksTable).where(and(eq(flashcardDecksTable.id, params.data.deckId), eq(flashcardDecksTable.userId, userId)));
  if (!row) {
    res.status(404).json({ error: "Deck not found" });
    return;
  }
  res.json(GetFlashcardDeckResponse.parse(deckShape(row)));
});

router.post("/pathways/:pathwayId/quizzes", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const params = GenerateQuizParams.safeParse(req.params);
  const parsed = GenerateQuizBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: validationMessage(params, parsed) });
    return;
  }
  const [pathway] = await db.select().from(learningPathwaysTable).where(and(eq(learningPathwaysTable.id, params.data.pathwayId), eq(learningPathwaysTable.userId, userId)));
  if (!pathway) {
    res.status(404).json({ error: "Pathway not found" });
    return;
  }
  try {
    const result = await generateJson(`Create ${parsed.data.questionCount ?? 5} multiple choice quiz questions about ${pathway.title}, specifically ${parsed.data.moduleTitle}. Return JSON only: {"quizTitle": string, "questions": [{"questionText": string, "options": string[4], "correctOptionIndex": number, "explanation": string}]}.`);
    const questions = (Array.isArray(result.questions) ? result.questions : []).map((question, index) => {
      const item = question as Record<string, unknown>;
      return { id: randomUUID(), questionText: String(item.questionText ?? `Question ${index + 1}`), options: Array.isArray(item.options) ? item.options.map(String) : [], correctOptionIndex: Number(item.correctOptionIndex ?? 0), explanation: String(item.explanation ?? "") } satisfies QuizQuestionData;
    });
    const [row] = await db.insert(quizzesTable).values({ pathwayId: pathway.id, userId, title: String(result.quizTitle ?? `${pathway.title} practice`), questions }).returning();
    res.status(201).json(GenerateQuizResponse.parse(quizShape(row)));
  } catch (error) {
    req.log.error({ err: error }, "Quiz generation failed");
    res.status(502).json({ error: "The AI tutor could not generate a quiz. Please try again." });
  }
});

router.get("/quizzes/:quizId", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const params = GetQuizParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db.select().from(quizzesTable).where(and(eq(quizzesTable.id, params.data.quizId), eq(quizzesTable.userId, userId)));
  if (!row) {
    res.status(404).json({ error: "Quiz not found" });
    return;
  }
  res.json(GetQuizResponse.parse(quizShape(row)));
});

router.post("/quizzes/:quizId/submit", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const params = SubmitQuizParams.safeParse(req.params);
  const parsed = SubmitQuizBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: validationMessage(params, parsed) });
    return;
  }
  const [row] = await db.select().from(quizzesTable).where(and(eq(quizzesTable.id, params.data.quizId), eq(quizzesTable.userId, userId)));
  if (!row) {
    res.status(404).json({ error: "Quiz not found" });
    return;
  }
  const questions = (Array.isArray(row.questions) ? row.questions : []) as QuizQuestionData[];
  const feedback = questions.map((question) => ({
    questionId: question.id,
    correct: parsed.data.answers[question.id] === question.correctOptionIndex,
    explanation: question.explanation,
  }));
  const correctCount = feedback.filter((item) => item.correct).length;
  const score = questions.length ? Math.round(correctCount / questions.length * 100) : 0;
  await db.update(quizzesTable).set({ completed: true, score: String(score) }).where(eq(quizzesTable.id, row.id));
  res.json(SubmitQuizResponse.parse({ score, correctCount, totalCount: questions.length, feedback }));
});

router.get("/pathways/:pathwayId/tutor", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const params = GetTutorSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db.select().from(tutorSessionsTable).where(and(eq(tutorSessionsTable.pathwayId, params.data.pathwayId), eq(tutorSessionsTable.userId, userId)));
  res.json(GetTutorSessionResponse.parse({ pathwayId: params.data.pathwayId, messages: row?.messages ?? [] }));
});

router.post("/pathways/:pathwayId/tutor", async (req, res): Promise<void> => {
  const userId = requireUser(req, res);
  if (!userId) return;
  const params = SendTutorMessageParams.safeParse(req.params);
  const parsed = SendTutorMessageBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: validationMessage(params, parsed) });
    return;
  }
  const [pathway] = await db.select().from(learningPathwaysTable).where(and(eq(learningPathwaysTable.id, params.data.pathwayId), eq(learningPathwaysTable.userId, userId)));
  if (!pathway) {
    res.status(404).json({ error: "Pathway not found" });
    return;
  }
  const [existing] = await db.select().from(tutorSessionsTable).where(and(eq(tutorSessionsTable.pathwayId, pathway.id), eq(tutorSessionsTable.userId, userId)));
  const messages = (existing?.messages ?? []) as TutorMessageData[];
  const userMessage = { id: randomUUID(), role: "user" as const, content: parsed.data.message, createdAt: new Date().toISOString() };
  try {
    const conversation = [...messages, userMessage].slice(-12).map((message) => `${message.role}: ${message.content}`).join("\n");
    const result = await generateJson(`You are StudySpark AI, a Socratic tutor. Help a ${pathway.difficultyLevel} learner study ${pathway.title}. Do not simply give the answer; ask one guiding question or explain the next useful step. Be warm, concise, and accurate. Conversation:\n${conversation}\nReturn JSON only: {"reply": string}`);
    const assistantMessage = { id: randomUUID(), role: "assistant" as const, content: String(result.reply ?? "Let's work through that together. What part feels least clear?"), createdAt: new Date().toISOString() };
    const updatedMessages = [...messages, userMessage, assistantMessage];
    if (existing) {
      await db.update(tutorSessionsTable).set({ messages: updatedMessages, updatedAt: new Date() }).where(eq(tutorSessionsTable.id, existing.id));
    } else {
      await db.insert(tutorSessionsTable).values({ pathwayId: pathway.id, userId, messages: updatedMessages });
    }
    res.json(SendTutorMessageResponse.parse({ pathwayId: pathway.id, messages: updatedMessages }));
  } catch (error) {
    req.log.error({ err: error }, "Tutor response failed");
    res.status(502).json({ error: "The AI tutor is temporarily unavailable. Please try again." });
  }
});

export default router;