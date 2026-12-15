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

export {
  advanceSection,
  answerQuestion,
  audioPlaysLeft,
  canAnswerQuestion,
  createExamSession,
  getCurrentSection,
  isExpired,
  recordAudioPlay,
  remainingSeconds,
  scoreExam,
  submitExam,
  validateExamDefinition,
} from "./cbt.js";
export type {
  ExamDefinition,
  ExamQuestion,
  ExamResult,
  ExamSection,
  ExamSession,
  ScoreScale,
  SectionScore,
} from "./cbt.js";

export { furiganaReading, parseFurigana, stripFurigana } from "./furigana.js";
export type { FuriganaSegment } from "./furigana.js";

export {
  X_DEFAULT_LIMIT,
  X_URL_WEIGHT,
  countWeighted,
  remainingWeighted,
} from "./text.js";

export {
  toExamDefinition,
  validateQuestionPack,
  validateQuestPack,
} from "./schema.js";
export type {
  ExamFromPackOptions,
  PackChoice,
  PackQuestion,
  PackSection,
  QuestionKind,
  QuestionPack,
  QuestPack,
  ValidationResult,
} from "./schema.js";
