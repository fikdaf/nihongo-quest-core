import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  calculateXp,
  canCompleteQuest,
  completeQuest,
  getUnlockedBadges,
  parseProgressState,
  resolveProgress,
  type BadgeDefinition,
  type QuestDefinition,
} from "./progression.js";

const quests: QuestDefinition[] = Array.from({ length: 30 }, (_, index) => {
  const day = index + 1;
  return {
    day,
    type: day === 30 ? "final_exam" : day % 5 === 0 ? "checkpoint" : "lesson",
  };
});

const badges: BadgeDefinition[] = [
  { id: "bronze", unlockDay: 5, requires: [1, 2, 3, 4] },
  { id: "silver", unlockDay: 10, requires: [6, 7, 8, 9] },
  {
    id: "gold",
    unlockDay: 30,
    requires: Array.from({ length: 29 }, (_, index) => index + 1),
  },
];

describe("calculateXp", () => {
  it("sums XP by quest type and counts duplicates once", () => {
    assert.equal(calculateXp([1, 2, 5, 5], quests), 100 + 100 + 250);
  });

  it("throws for a day without a quest definition", () => {
    assert.throws(() => calculateXp([3], quests.slice(0, 2)), /day-03/);
  });

  it("throws for days outside 1 to 30", () => {
    assert.throws(() => calculateXp([31], quests), /between 1 and 30/);
  });
});

describe("getUnlockedBadges", () => {
  it("unlocks a badge only when its requirements are complete", () => {
    assert.deepEqual(getUnlockedBadges([1, 2, 3, 5], badges), []);
    assert.deepEqual(getUnlockedBadges([1, 2, 3, 4, 5], badges), ["bronze"]);
  });
});

describe("resolveProgress", () => {
  it("starts at day 1 in the foundation phase", () => {
    const state = resolveProgress([], { quests, badges });
    assert.equal(state.currentDay, 1);
    assert.equal(state.currentPhase, "foundation");
    assert.equal(state.xp, 0);
  });

  it("points at the first incomplete day", () => {
    const state = resolveProgress([1, 2, 3, 4, 5], { quests, badges });
    assert.equal(state.currentDay, 6);
    assert.equal(state.currentPhase, "novice");
    assert.deepEqual(state.badges, ["bronze"]);
  });

  it("caps at day 30 when everything is complete", () => {
    const all = Array.from({ length: 30 }, (_, index) => index + 1);
    const state = resolveProgress(all, { quests, badges });
    assert.equal(state.currentDay, 30);
    assert.equal(state.currentPhase, "career");
    assert.deepEqual(state.badges, ["bronze", "gold", "silver"]);
  });
});

describe("completeQuest", () => {
  it("allows day 1 and then requires the previous day", () => {
    assert.equal(canCompleteQuest(1, []), true);
    assert.equal(canCompleteQuest(2, []), false);
    assert.deepEqual(completeQuest(1, []), [1]);
    assert.throws(() => completeQuest(3, [1]), /day-03 requires day-02/);
  });

  it("keeps the completed list sorted and unique", () => {
    assert.deepEqual(completeQuest(2, [1, 1]), [1, 2]);
  });
});

describe("parseProgressState", () => {
  it("round trips a resolved state through JSON", () => {
    const state = resolveProgress([1, 2, 3], { quests, badges });
    const parsed = parseProgressState(JSON.parse(JSON.stringify(state)));
    assert.deepEqual(parsed, state);
  });

  it("rejects malformed states", () => {
    assert.throws(() => parseProgressState(null), /must be an object/);
    assert.throws(
      () => parseProgressState({ version: 2 }),
      /version must be 1/,
    );
    assert.throws(
      () =>
        parseProgressState({
          version: 1,
          completedQuests: [99],
          xp: 0,
          badges: [],
          currentDay: 1,
          currentPhase: "foundation",
        }),
      /between 1 and 30/,
    );
  });
});
