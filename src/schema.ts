/**
 * JSON schemas for question packs and quest packs, with validators that
 * collect every problem instead of throwing on the first one. The format is
 * designed so teachers can write packs by hand and AI tools can generate
 * packs that a validator can check before learners ever see them.
 */

import type { ExamDefinition, ScoreScale } from "./cbt.js";
import type { BadgeDefinition, QuestDefinition } from "./progression.js";

export type QuestionKind = "multiple_choice" | "listening" | "reading";

export interface PackChoice {
  id: string;
  text: string;
}

export interface PackQuestion {
  id: string;
  sectionId: string;
  kind: QuestionKind;
  /** Question text. Furigana notation such as 漢字（かんじ） is supported. */
  prompt: string;
  choices: PackChoice[];
  correctChoiceId: string;
  explanation?: string;
  /** Audio file URL for listening questions. */
  audioUrl?: string;
  maxAudioPlays?: number;
  tags?: string[];
}

export interface PackSection {
  id: string;
  title: string;
}

export interface QuestionPack {
  version: 1;
  id: string;
  title: string;
  description?: string;
  sections: PackSection[];
  questions: PackQuestion[];
}

export interface QuestPack {
  version: 1;
  id: string;
  title: string;
  quests: (QuestDefinition & { title?: string })[];
  badges: BadgeDefinition[];
}

export interface ValidationResult<T> {
  valid: boolean;
  errors: string[];
  value: T | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requireString(
  errors: string[],
  obj: Record<string, unknown>,
  key: string,
  where: string,
): string | null {
  const value = obj[key];
  if (typeof value !== "string" || value.trim() === "") {
    errors.push(`${where}.${key} must be a non-empty string`);
    return null;
  }
  return value;
}

const QUESTION_KINDS: readonly string[] = [
  "multiple_choice",
  "listening",
  "reading",
];

/** Validate an unknown value as a question pack, collecting all errors. */
export function validateQuestionPack(
  value: unknown,
): ValidationResult<QuestionPack> {
  const errors: string[] = [];
  if (!isRecord(value)) {
    return { valid: false, errors: ["pack must be an object"], value: null };
  }
  if (value.version !== 1) errors.push("pack.version must be 1");
  requireString(errors, value, "id", "pack");
  requireString(errors, value, "title", "pack");

  const sectionIds = new Set<string>();
  if (!Array.isArray(value.sections) || value.sections.length === 0) {
    errors.push("pack.sections must be a non-empty array");
  } else {
    value.sections.forEach((section, index) => {
      const where = `pack.sections[${index}]`;
      if (!isRecord(section)) {
        errors.push(`${where} must be an object`);
        return;
      }
      const id = requireString(errors, section, "id", where);
      requireString(errors, section, "title", where);
      if (id) {
        if (sectionIds.has(id)) errors.push(`duplicate section id: ${id}`);
        sectionIds.add(id);
      }
    });
  }

  const questionIds = new Set<string>();
  if (!Array.isArray(value.questions) || value.questions.length === 0) {
    errors.push("pack.questions must be a non-empty array");
  } else {
    value.questions.forEach((question, index) => {
      const where = `pack.questions[${index}]`;
      if (!isRecord(question)) {
        errors.push(`${where} must be an object`);
        return;
      }
      const id = requireString(errors, question, "id", where);
      if (id) {
        if (questionIds.has(id)) errors.push(`duplicate question id: ${id}`);
        questionIds.add(id);
      }
      const sectionId = requireString(errors, question, "sectionId", where);
      if (sectionId && sectionIds.size > 0 && !sectionIds.has(sectionId)) {
        errors.push(`${where}.sectionId references unknown section ${sectionId}`);
      }
      if (
        typeof question.kind !== "string" ||
        !QUESTION_KINDS.includes(question.kind)
      ) {
        errors.push(
          `${where}.kind must be one of ${QUESTION_KINDS.join(", ")}`,
        );
      }
      requireString(errors, question, "prompt", where);
      const choiceIds = new Set<string>();
      if (!Array.isArray(question.choices) || question.choices.length < 2) {
        errors.push(`${where}.choices must contain at least 2 choices`);
      }
      if (Array.isArray(question.choices)) {
        question.choices.forEach((choice, choiceIndex) => {
          const choiceWhere = `${where}.choices[${choiceIndex}]`;
          if (!isRecord(choice)) {
            errors.push(`${choiceWhere} must be an object`);
            return;
          }
          const choiceId = requireString(errors, choice, "id", choiceWhere);
          requireString(errors, choice, "text", choiceWhere);
          if (choiceId) {
            if (choiceIds.has(choiceId)) {
              errors.push(`${where} has duplicate choice id: ${choiceId}`);
            }
            choiceIds.add(choiceId);
          }
        });
      }
      const correct = requireString(errors, question, "correctChoiceId", where);
      if (correct && choiceIds.size > 0 && !choiceIds.has(correct)) {
        errors.push(
          `${where}.correctChoiceId ${correct} is not one of its choices`,
        );
      }
      if (question.kind === "listening" && question.audioUrl !== undefined) {
        if (typeof question.audioUrl !== "string" || question.audioUrl === "") {
          errors.push(`${where}.audioUrl must be a non-empty string`);
        }
      }
      if (
        question.maxAudioPlays !== undefined &&
        (!Number.isInteger(question.maxAudioPlays) ||
          (question.maxAudioPlays as number) < 0)
      ) {
        errors.push(`${where}.maxAudioPlays must be a non-negative integer`);
      }
    });
  }

  if (errors.length > 0) return { valid: false, errors, value: null };
  return { valid: true, errors: [], value: value as unknown as QuestionPack };
}

/** Validate an unknown value as a quest pack, collecting all errors. */
export function validateQuestPack(
  value: unknown,
): ValidationResult<QuestPack> {
  const errors: string[] = [];
  if (!isRecord(value)) {
    return { valid: false, errors: ["pack must be an object"], value: null };
  }
  if (value.version !== 1) errors.push("pack.version must be 1");
  requireString(errors, value, "id", "pack");
  requireString(errors, value, "title", "pack");

  const days = new Set<number>();
  if (!Array.isArray(value.quests) || value.quests.length === 0) {
    errors.push("pack.quests must be a non-empty array");
  } else {
    value.quests.forEach((quest, index) => {
      const where = `pack.quests[${index}]`;
      if (!isRecord(quest)) {
        errors.push(`${where} must be an object`);
        return;
      }
      if (
        !Number.isInteger(quest.day) ||
        (quest.day as number) < 1 ||
        (quest.day as number) > 30
      ) {
        errors.push(`${where}.day must be an integer between 1 and 30`);
      } else if (days.has(quest.day as number)) {
        errors.push(`duplicate quest day: ${quest.day as number}`);
      } else {
        days.add(quest.day as number);
      }
      if (!["lesson", "checkpoint", "final_exam"].includes(quest.type as string)) {
        errors.push(`${where}.type must be lesson, checkpoint, or final_exam`);
      }
    });
  }

  if (!Array.isArray(value.badges)) {
    errors.push("pack.badges must be an array");
  } else {
    const badgeIds = new Set<string>();
    value.badges.forEach((badge, index) => {
      const where = `pack.badges[${index}]`;
      if (!isRecord(badge)) {
        errors.push(`${where} must be an object`);
        return;
      }
      const id = requireString(errors, badge, "id", where);
      if (id) {
        if (badgeIds.has(id)) errors.push(`duplicate badge id: ${id}`);
        badgeIds.add(id);
      }
      if (
        !Number.isInteger(badge.unlockDay) ||
        (badge.unlockDay as number) < 1 ||
        (badge.unlockDay as number) > 30
      ) {
        errors.push(`${where}.unlockDay must be an integer between 1 and 30`);
      }
      if (
        !Array.isArray(badge.requires) ||
        !badge.requires.every(
          (day) => Number.isInteger(day) && day >= 1 && day <= 30,
        )
      ) {
        errors.push(`${where}.requires must be an array of days 1 to 30`);
      }
    });
  }

  if (errors.length > 0) return { valid: false, errors, value: null };
  return { valid: true, errors: [], value: value as unknown as QuestPack };
}

export interface ExamFromPackOptions {
  durationSeconds: number;
  passingScore?: number;
  scoreScale?: ScoreScale;
}

/** Turn a validated question pack into a CBT exam definition. */
export function toExamDefinition(
  pack: QuestionPack,
  options: ExamFromPackOptions,
): ExamDefinition {
  const exam: ExamDefinition = {
    id: pack.id,
    title: pack.title,
    durationSeconds: options.durationSeconds,
    sections: pack.sections,
    questions: pack.questions.map((question) => ({
      id: question.id,
      sectionId: question.sectionId,
      correctAnswer: question.correctChoiceId,
      hasAudio: question.kind === "listening",
      ...(question.maxAudioPlays !== undefined
        ? { maxAudioPlays: question.maxAudioPlays }
        : {}),
    })),
    ...(options.passingScore !== undefined
      ? { passingScore: options.passingScore }
      : {}),
    ...(options.scoreScale !== undefined
      ? { scoreScale: options.scoreScale }
      : {}),
  };
  return exam;
}
