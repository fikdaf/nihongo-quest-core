// Run after building: npm run build && node examples/progression.mjs
import { completeQuest, resolveProgress } from "../dist/index.js";

const quests = Array.from({ length: 30 }, (_, i) => ({
  day: i + 1,
  type: i + 1 === 30 ? "final_exam" : (i + 1) % 5 === 0 ? "checkpoint" : "lesson",
}));

const badges = [
  { id: "bronze", unlockDay: 5, requires: [1, 2, 3, 4] },
  { id: "silver", unlockDay: 10, requires: [6, 7, 8, 9] },
];

let completed = [];
for (const day of [1, 2, 3, 4, 5]) {
  completed = completeQuest(day, completed);
}

const state = resolveProgress(completed, { quests, badges });
console.log(state);
// {
//   version: 1,
//   completedQuests: [1, 2, 3, 4, 5],
//   xp: 650,
//   badges: ["bronze"],
//   currentDay: 6,
//   currentPhase: "novice"
// }
