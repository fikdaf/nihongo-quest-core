/**
 * Progression engine for a 30 day gamified study quest.
 *
 * The engine is headless: it knows nothing about UI, storage, or lesson
 * content. Callers supply quest and badge definitions, keep the list of
 * completed quest days wherever they like, and ask the engine to resolve
 * XP, badges, the current day, and the current phase.
 */

export type Phase =
  | "foundation"
  | "novice"
  | "adept"
  | "kanji"
  | "workplace"
  | "career";

export type QuestType = "lesson" | "checkpoint" | "final_exam";

export interface QuestDefinition {
  /** Quest day, an integer between 1 and 30. */
  day: number;
  type: QuestType;
}

export interface BadgeDefinition {
  id: string;
  /** Day that must be completed for this badge to unlock. */
  unlockDay: number;
  /** Earlier days that must also be completed. */
  requires: readonly number[];
}

export interface ProgressState {
  version: 1;
  completedQuests: number[];
  xp: number;
  badges: string[];
  currentDay: number;
  currentPhase: Phase;
}

export interface ProgressConfig {
  quests: readonly QuestDefinition[];
  badges: readonly BadgeDefinition[];
}

/** XP awarded per quest type. */
export const XP_BY_QUEST_TYPE: Record<QuestType, number> = {
  lesson: 100,
  checkpoint: 250,
  final_exam: 500,
};

const PHASES: readonly [Phase, number, number][] = [
  ["foundation", 1, 5],
  ["novice", 6, 10],
  ["adept", 11, 15],
  ["kanji", 16, 20],
  ["workplace", 21, 25],
  ["career", 26, 30],
];

function phaseForDay(day: number): Phase {
  const phase = PHASES.find(([, start, end]) => day >= start && day <= end);
  if (!phase) throw new Error(`invalid day: ${day}`);
  return phase[0];
}

function validateDays(days: readonly number[]): void {
  for (const day of days) {
    if (!Number.isInteger(day) || day < 1 || day > 30) {
      throw new Error("days must be integers between 1 and 30");
    }
  }
}

/** Total XP for the completed quests. Duplicate days count once. */
export function calculateXp(
  completedQuests: readonly number[],
  quests: readonly QuestDefinition[],
): number {
  validateDays(completedQuests);
  const byDay = new Map(quests.map((quest) => [quest.day, quest]));
  return [...new Set(completedQuests)].reduce((total, day) => {
    const quest = byDay.get(day);
    if (!quest) {
      throw new Error(
        `missing quest definition for day-${String(day).padStart(2, "0")}`,
      );
    }
    return total + XP_BY_QUEST_TYPE[quest.type];
  }, 0);
}

/** Ids of every badge unlocked by the completed quests, sorted. */
export function getUnlockedBadges(
  completedQuests: readonly number[],
  badges: readonly BadgeDefinition[],
): string[] {
  const completed = new Set(completedQuests);
  return badges
    .filter(
      (badge) =>
        completed.has(badge.unlockDay) &&
        badge.requires.every((day) => completed.has(day)),
    )
    .map((badge) => badge.id)
    .sort();
}

/**
 * Resolve the full progress state from the completed quest days.
 * The current day is the first incomplete day, or 30 when all are done.
 */
export function resolveProgress(
  completedQuests: readonly number[],
  config: ProgressConfig,
): ProgressState {
  validateDays(completedQuests);
  const completed = [...new Set(completedQuests)].sort((a, b) => a - b);
  const xp = calculateXp(completed, config.quests);
  const badges = getUnlockedBadges(completed, config.badges);
  const currentDay =
    completed.length === 30
      ? 30
      : Array.from({ length: 30 }, (_, index) => index + 1).find(
          (day) => !completed.includes(day),
        ) ?? 30;

  return {
    version: 1,
    completedQuests: completed,
    xp,
    badges,
    currentDay,
    currentPhase: phaseForDay(currentDay),
  };
}

/** A quest can be completed when the previous day is already done. */
export function canCompleteQuest(
  day: number,
  completedQuests: readonly number[],
): boolean {
  validateDays([day]);
  if (day === 1) return true;
  return completedQuests.includes(day - 1);
}

/**
 * Return a new completed list with the quest added, sorted.
 * Throws when the previous day is not completed yet.
 */
export function completeQuest(
  day: number,
  completedQuests: readonly number[],
): number[] {
  validateDays([day]);
  if (!canCompleteQuest(day, completedQuests)) {
    throw new Error(
      `day-${String(day).padStart(2, "0")} requires day-${String(day - 1).padStart(2, "0")}`,
    );
  }
  return [...new Set([...completedQuests, day])].sort((a, b) => a - b);
}

/**
 * Validate and normalize a progress state loaded from storage.
 * Accepts the object produced by resolveProgress, for example after a
 * JSON round trip, and throws on anything malformed.
 */
export function parseProgressState(value: unknown): ProgressState {
  if (typeof value !== "object" || value === null) {
    throw new Error("progress state must be an object");
  }
  const state = value as Record<string, unknown>;
  if (state.version !== 1) {
    throw new Error("progress state version must be 1");
  }
  if (!Array.isArray(state.completedQuests)) {
    throw new Error("completedQuests must be an array");
  }
  validateDays(state.completedQuests as number[]);
  if (typeof state.xp !== "number" || state.xp < 0) {
    throw new Error("xp must be a non-negative number");
  }
  if (
    !Array.isArray(state.badges) ||
    !state.badges.every((badge) => typeof badge === "string")
  ) {
    throw new Error("badges must be an array of strings");
  }
  if (
    typeof state.currentDay !== "number" ||
    !Number.isInteger(state.currentDay) ||
    state.currentDay < 1 ||
    state.currentDay > 30
  ) {
    throw new Error("currentDay must be an integer between 1 and 30");
  }
  const phases = PHASES.map(([phase]) => phase);
  if (!phases.includes(state.currentPhase as Phase)) {
    throw new Error("currentPhase is not a known phase");
  }
  return {
    version: 1,
    completedQuests: [...new Set(state.completedQuests as number[])].sort(
      (a, b) => a - b,
    ),
    xp: state.xp,
    badges: [...(state.badges as string[])].sort(),
    currentDay: state.currentDay,
    currentPhase: state.currentPhase as Phase,
  };
}
