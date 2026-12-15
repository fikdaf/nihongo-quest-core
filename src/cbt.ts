/**
 * Headless CBT exam engine that mirrors real JFT-Basic style conditions:
 * sections run in order and lock once left, one countdown covers the whole
 * exam, listening audio can be replayed a limited number of times, and the
 * result reports per section scores plus a scaled total estimate.
 *
 * The engine is pure state and rules. Callers own the UI, the clock display,
 * audio playback, and question content.
 */

export interface ExamQuestion {
  id: string;
  sectionId: string;
  /** The correct answer value, compared with strict equality. */
  correctAnswer: string;
  /** True when the question has listening audio. */
  hasAudio?: boolean;
  /** Maximum audio plays. Defaults to 2 for audio questions. */
  maxAudioPlays?: number;
}

export interface ExamSection {
  id: string;
  title: string;
}

export interface ScoreScale {
  min: number;
  max: number;
}

export interface ExamDefinition {
  id: string;
  title: string;
  /** Whole exam countdown in seconds, for example 3600 for 60 minutes. */
  durationSeconds: number;
  sections: readonly ExamSection[];
  questions: readonly ExamQuestion[];
  /** Scaled score needed to pass, for example 200 on a 10 to 250 scale. */
  passingScore?: number;
  /** Scaled score range. Defaults to 0 to 100. */
  scoreScale?: ScoreScale;
}

export interface ExamSession {
  version: 1;
  examId: string;
  startedAtEpochMs: number;
  currentSectionIndex: number;
  answers: Record<string, string>;
  audioPlays: Record<string, number>;
  submittedAtEpochMs: number | null;
}

export interface SectionScore {
  sectionId: string;
  title: string;
  correct: number;
  total: number;
  answered: number;
  percent: number;
}

export interface ExamResult {
  examId: string;
  sections: SectionScore[];
  correct: number;
  total: number;
  answered: number;
  percent: number;
  /** Linear estimate on the exam score scale, rounded to an integer. */
  scaledScore: number;
  passed: boolean | null;
}

const DEFAULT_MAX_AUDIO_PLAYS = 2;

/** Check an exam definition for structural mistakes. Throws on problems. */
export function validateExamDefinition(exam: ExamDefinition): void {
  if (!exam.id) throw new Error("exam id is required");
  if (!Number.isFinite(exam.durationSeconds) || exam.durationSeconds <= 0) {
    throw new Error("durationSeconds must be a positive number");
  }
  if (exam.sections.length === 0) {
    throw new Error("exam must have at least one section");
  }
  const sectionIds = new Set<string>();
  for (const section of exam.sections) {
    if (sectionIds.has(section.id)) {
      throw new Error(`duplicate section id: ${section.id}`);
    }
    sectionIds.add(section.id);
  }
  if (exam.questions.length === 0) {
    throw new Error("exam must have at least one question");
  }
  const questionIds = new Set<string>();
  for (const question of exam.questions) {
    if (questionIds.has(question.id)) {
      throw new Error(`duplicate question id: ${question.id}`);
    }
    questionIds.add(question.id);
    if (!sectionIds.has(question.sectionId)) {
      throw new Error(
        `question ${question.id} references unknown section ${question.sectionId}`,
      );
    }
    if (
      question.maxAudioPlays !== undefined &&
      (!Number.isInteger(question.maxAudioPlays) || question.maxAudioPlays < 0)
    ) {
      throw new Error(
        `question ${question.id} maxAudioPlays must be a non-negative integer`,
      );
    }
  }
  for (const section of exam.sections) {
    if (!exam.questions.some((q) => q.sectionId === section.id)) {
      throw new Error(`section ${section.id} has no questions`);
    }
  }
  const scale = exam.scoreScale ?? { min: 0, max: 100 };
  if (scale.max <= scale.min) {
    throw new Error("scoreScale max must be greater than min");
  }
}

/** Start a new session. `nowEpochMs` is injected so tests stay deterministic. */
export function createExamSession(
  exam: ExamDefinition,
  nowEpochMs: number,
): ExamSession {
  validateExamDefinition(exam);
  return {
    version: 1,
    examId: exam.id,
    startedAtEpochMs: nowEpochMs,
    currentSectionIndex: 0,
    answers: {},
    audioPlays: {},
    submittedAtEpochMs: null,
  };
}

export function getCurrentSection(
  session: ExamSession,
  exam: ExamDefinition,
): ExamSection {
  const section = exam.sections[session.currentSectionIndex];
  if (!section) throw new Error("session section index out of range");
  return section;
}

/** Seconds left on the whole exam countdown, never below zero. */
export function remainingSeconds(
  session: ExamSession,
  exam: ExamDefinition,
  nowEpochMs: number,
): number {
  const elapsed = Math.floor((nowEpochMs - session.startedAtEpochMs) / 1000);
  return Math.max(0, exam.durationSeconds - elapsed);
}

export function isExpired(
  session: ExamSession,
  exam: ExamDefinition,
  nowEpochMs: number,
): boolean {
  return remainingSeconds(session, exam, nowEpochMs) <= 0;
}

function assertActive(
  session: ExamSession,
  exam: ExamDefinition,
  nowEpochMs: number,
): void {
  if (session.examId !== exam.id) {
    throw new Error("session does not belong to this exam");
  }
  if (session.submittedAtEpochMs !== null) {
    throw new Error("exam already submitted");
  }
  if (isExpired(session, exam, nowEpochMs)) {
    throw new Error("exam time is up");
  }
}

function findQuestion(exam: ExamDefinition, questionId: string): ExamQuestion {
  const question = exam.questions.find((q) => q.id === questionId);
  if (!question) throw new Error(`unknown question: ${questionId}`);
  return question;
}

/**
 * True when the question belongs to the current section. Earlier sections
 * are locked once left, and later sections cannot be answered early.
 */
export function canAnswerQuestion(
  session: ExamSession,
  exam: ExamDefinition,
  questionId: string,
  nowEpochMs: number,
): boolean {
  if (session.submittedAtEpochMs !== null) return false;
  if (isExpired(session, exam, nowEpochMs)) return false;
  const question = exam.questions.find((q) => q.id === questionId);
  if (!question) return false;
  return question.sectionId === getCurrentSection(session, exam).id;
}

/** Record or change an answer in the current section. Returns a new session. */
export function answerQuestion(
  session: ExamSession,
  exam: ExamDefinition,
  questionId: string,
  answer: string,
  nowEpochMs: number,
): ExamSession {
  assertActive(session, exam, nowEpochMs);
  const question = findQuestion(exam, questionId);
  const current = getCurrentSection(session, exam);
  if (question.sectionId !== current.id) {
    throw new Error(
      `question ${questionId} is not in the current section ${current.id}`,
    );
  }
  return {
    ...session,
    answers: { ...session.answers, [questionId]: answer },
  };
}

/**
 * Move to the next section, locking the current one. Throws on the last
 * section, where submitExam is the way out.
 */
export function advanceSection(
  session: ExamSession,
  exam: ExamDefinition,
  nowEpochMs: number,
): ExamSession {
  assertActive(session, exam, nowEpochMs);
  if (session.currentSectionIndex >= exam.sections.length - 1) {
    throw new Error("already on the last section, submit the exam instead");
  }
  return { ...session, currentSectionIndex: session.currentSectionIndex + 1 };
}

/** Audio plays left for a question, or null when it has no audio. */
export function audioPlaysLeft(
  session: ExamSession,
  exam: ExamDefinition,
  questionId: string,
): number | null {
  const question = findQuestion(exam, questionId);
  if (!question.hasAudio) return null;
  const max = question.maxAudioPlays ?? DEFAULT_MAX_AUDIO_PLAYS;
  return Math.max(0, max - (session.audioPlays[questionId] ?? 0));
}

/**
 * Record one listening audio play. Throws when the replay limit for the
 * question is reached, mirroring the real exam rule.
 */
export function recordAudioPlay(
  session: ExamSession,
  exam: ExamDefinition,
  questionId: string,
  nowEpochMs: number,
): ExamSession {
  assertActive(session, exam, nowEpochMs);
  const question = findQuestion(exam, questionId);
  if (!question.hasAudio) {
    throw new Error(`question ${questionId} has no audio`);
  }
  const current = getCurrentSection(session, exam);
  if (question.sectionId !== current.id) {
    throw new Error(
      `question ${questionId} is not in the current section ${current.id}`,
    );
  }
  const left = audioPlaysLeft(session, exam, questionId) ?? 0;
  if (left <= 0) {
    throw new Error(`audio replay limit reached for question ${questionId}`);
  }
  return {
    ...session,
    audioPlays: {
      ...session.audioPlays,
      [questionId]: (session.audioPlays[questionId] ?? 0) + 1,
    },
  };
}

/** Submit the exam. Safe to call after time is up for auto submission. */
export function submitExam(
  session: ExamSession,
  exam: ExamDefinition,
  nowEpochMs: number,
): ExamSession {
  if (session.examId !== exam.id) {
    throw new Error("session does not belong to this exam");
  }
  if (session.submittedAtEpochMs !== null) {
    throw new Error("exam already submitted");
  }
  return { ...session, submittedAtEpochMs: nowEpochMs };
}

/**
 * Score a session: per section breakdown, totals, a scaled score estimate,
 * and pass or fail when the exam defines a passing score. Unanswered
 * questions count as wrong. The scaled score is a linear estimate for
 * practice feedback, not an official exam score.
 */
export function scoreExam(
  session: ExamSession,
  exam: ExamDefinition,
): ExamResult {
  validateExamDefinition(exam);
  if (session.examId !== exam.id) {
    throw new Error("session does not belong to this exam");
  }
  const sections: SectionScore[] = exam.sections.map((section) => {
    const questions = exam.questions.filter(
      (q) => q.sectionId === section.id,
    );
    const correct = questions.filter(
      (q) => session.answers[q.id] === q.correctAnswer,
    ).length;
    const answered = questions.filter(
      (q) => session.answers[q.id] !== undefined,
    ).length;
    return {
      sectionId: section.id,
      title: section.title,
      correct,
      total: questions.length,
      answered,
      percent: questions.length === 0 ? 0 : (correct / questions.length) * 100,
    };
  });
  const correct = sections.reduce((sum, s) => sum + s.correct, 0);
  const total = sections.reduce((sum, s) => sum + s.total, 0);
  const answered = sections.reduce((sum, s) => sum + s.answered, 0);
  const percent = total === 0 ? 0 : (correct / total) * 100;
  const scale = exam.scoreScale ?? { min: 0, max: 100 };
  const scaledScore = Math.round(
    scale.min + (correct / total) * (scale.max - scale.min),
  );
  return {
    examId: exam.id,
    sections,
    correct,
    total,
    answered,
    percent,
    scaledScore,
    passed:
      exam.passingScore === undefined
        ? null
        : scaledScore >= exam.passingScore,
  };
}
