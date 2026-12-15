import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  toExamDefinition,
  validateQuestionPack,
  validateQuestPack,
} from "./schema.js";

const samplePack = JSON.parse(
  readFileSync(new URL("../examples/sample-pack.json", import.meta.url), "utf8"),
) as unknown;

describe("validateQuestionPack", () => {
  it("accepts the bundled sample pack", () => {
    const result = validateQuestionPack(samplePack);
    assert.deepEqual(result.errors, []);
    assert.equal(result.valid, true);
    assert.equal(result.value?.questions.length, 20);
  });

  it("collects every problem instead of stopping at the first", () => {
    const result = validateQuestionPack({
      version: 2,
      id: "",
      sections: [{ id: "s1", title: "One" }],
      questions: [
        {
          id: "q1",
          sectionId: "missing",
          kind: "essay",
          prompt: "",
          choices: [{ id: "a", text: "A" }],
          correctChoiceId: "z",
        },
      ],
    });
    assert.equal(result.valid, false);
    assert.ok(result.errors.length >= 5);
    assert.ok(result.errors.some((e) => e.includes("unknown section")));
    assert.ok(result.errors.some((e) => e.includes("correctChoiceId")));
  });

  it("rejects duplicate question and choice ids", () => {
    const pack = structuredClone(samplePack) as {
      questions: { id: string; choices: { id: string }[] }[];
    };
    pack.questions[1]!.id = pack.questions[0]!.id;
    pack.questions[2]!.choices[1]!.id = pack.questions[2]!.choices[0]!.id;
    const result = validateQuestionPack(pack);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes("duplicate question")));
    assert.ok(result.errors.some((e) => e.includes("duplicate choice")));
  });
});

describe("validateQuestPack", () => {
  it("accepts a 30 day quest pack", () => {
    const result = validateQuestPack({
      version: 1,
      id: "quest-30",
      title: "30 Day Quest",
      quests: Array.from({ length: 30 }, (_, i) => ({
        day: i + 1,
        type: i + 1 === 30 ? "final_exam" : "lesson",
      })),
      badges: [{ id: "bronze", unlockDay: 5, requires: [1, 2, 3, 4] }],
    });
    assert.equal(result.valid, true);
  });

  it("rejects days outside 1 to 30", () => {
    const result = validateQuestPack({
      version: 1,
      id: "bad",
      title: "Bad",
      quests: [{ day: 31, type: "lesson" }],
      badges: [],
    });
    assert.equal(result.valid, false);
  });
});

describe("toExamDefinition", () => {
  it("bridges a pack into the CBT engine", () => {
    const pack = validateQuestionPack(samplePack).value;
    assert.ok(pack);
    const exam = toExamDefinition(pack, {
      durationSeconds: 1800,
      passingScore: 200,
      scoreScale: { min: 10, max: 250 },
    });
    assert.equal(exam.questions.length, 20);
    assert.equal(exam.sections.length, 4);
    const listening = exam.questions.filter((q) => q.hasAudio);
    assert.equal(listening.length, 5);
  });
});
