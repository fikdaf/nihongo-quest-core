export {
  XP_BY_QUEST_TYPE,
  calculateXp,
  canCompleteQuest,
  completeQuest,
  getUnlockedBadges,
  parseProgressState,
  resolveProgress,
} from "./progression.js";
export type {
  BadgeDefinition,
  Phase,
  ProgressConfig,
  ProgressState,
  QuestDefinition,
  QuestType,
} from "./progression.js";
